_MAX_HARD_LIMIT = 65536
_VALID_KINDS = {"file", "socket", "pipe", "tty"}


def _require_int(value: int, name: str) -> int:
    if isinstance(value, bool) or not isinstance(value, int):
        raise ValueError(f"{name} must be an integer")
    return value


class FileDescriptorTable:
    def __init__(self, soft_limit: int, hard_limit: int) -> None:
        soft = _require_int(soft_limit, "soft_limit")
        hard = _require_int(hard_limit, "hard_limit")
        if soft < 3 or hard < soft or hard > _MAX_HARD_LIMIT:
            raise ValueError("limits must satisfy 3 <= soft_limit <= hard_limit <= 65536")

        self._soft_limit = soft
        self._hard_limit = hard
        self._next_ofd_id = 1
        self._fd_to_ofd: dict[int, int] = {}
        self._ofds: dict[int, dict] = {}

        self._init_stdio(0, "/dev/stdin")
        self._init_stdio(1, "/dev/stdout")
        self._init_stdio(2, "/dev/stderr")

    def _init_stdio(self, fd: int, path: str) -> None:
        ofd_id = self._next_ofd_id
        self._next_ofd_id += 1
        self._ofds[ofd_id] = {"path": path, "kind": "tty", "ref_count": 1}
        self._fd_to_ofd[fd] = ofd_id

    def _find_lowest_free_fd(self) -> int | None:
        for fd in range(self._soft_limit):
            if fd not in self._fd_to_ofd:
                return fd
        return None

    def open(self, path: str, kind: str = "file") -> int:
        if not isinstance(path, str) or len(path.strip()) == 0:
            raise ValueError("path must be a non-empty string")
        if kind not in _VALID_KINDS:
            raise ValueError(f"unsupported descriptor kind: {kind}")

        fd = self._find_lowest_free_fd()
        if fd is None:
            raise OSError(f"EMFILE: too many open files (soft_limit={self._soft_limit})")

        ofd_id = self._next_ofd_id
        self._next_ofd_id += 1
        self._ofds[ofd_id] = {"path": path, "kind": kind, "ref_count": 1}
        self._fd_to_ofd[fd] = ofd_id
        return fd

    def dup(self, old_fd: int) -> int:
        old = _require_int(old_fd, "old_fd")
        if old not in self._fd_to_ofd:
            raise OSError(f"EBADF: bad file descriptor {old}")

        new_fd = self._find_lowest_free_fd()
        if new_fd is None:
            raise OSError(f"EMFILE: too many open files (soft_limit={self._soft_limit})")

        ofd_id = self._fd_to_ofd[old]
        self._ofds[ofd_id]["ref_count"] += 1
        self._fd_to_ofd[new_fd] = ofd_id
        return new_fd

    def close(self, fd: int) -> dict:
        target = _require_int(fd, "fd")
        if target not in self._fd_to_ofd:
            raise OSError(f"EBADF: bad file descriptor {target}")

        ofd_id = self._fd_to_ofd.pop(target)
        ofd = self._ofds[ofd_id]
        ofd["ref_count"] -= 1

        released = False
        if ofd["ref_count"] == 0:
            del self._ofds[ofd_id]
            released = True

        return {"closed_fd": target, "underlying_released": released}

    def set_soft_limit(self, new_limit: int) -> None:
        limit = _require_int(new_limit, "new_limit")
        if limit < 3 or limit > self._hard_limit:
            raise ValueError(f"new_limit must be between 3 and hard_limit ({self._hard_limit})")
        self._soft_limit = limit

    def stats(self) -> dict:
        return {
            "soft_limit": self._soft_limit,
            "hard_limit": self._hard_limit,
            "open_fd_count": len(self._fd_to_ofd),
            "active_ofd_count": len(self._ofds),
            "lowest_free_fd": self._find_lowest_free_fd(),
        }
