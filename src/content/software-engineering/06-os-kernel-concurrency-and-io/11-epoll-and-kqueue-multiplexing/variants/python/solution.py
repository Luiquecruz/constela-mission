def _require_non_negative_int(value: int, name: str) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or value < 0:
        raise ValueError(f"{name} must be a non-negative integer")
    return value


def _require_positive_int(value: int, name: str) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or value <= 0:
        raise ValueError(f"{name} must be a positive integer")
    return value


def _is_eligible(entry: dict) -> bool:
    if entry["unread_bytes"] <= 0:
        return False
    return True if entry["trigger_mode"] == "level" else entry["edge_armed"]


class EpollSimulator:
    def __init__(self) -> None:
        self._entries: dict[int, dict] = {}
        self._total_ready_scans = 0
        self._total_poll_equivalent_scans = 0

    def register(self, fd: int, trigger_mode: str = "level") -> None:
        target_fd = _require_non_negative_int(fd, "fd")
        if trigger_mode not in {"level", "edge"}:
            raise ValueError(f"unsupported trigger_mode: {trigger_mode}")
        if target_fd in self._entries:
            raise ValueError(f"fd {target_fd} is already registered")
        self._entries[target_fd] = {
            "fd": target_fd,
            "trigger_mode": trigger_mode,
            "unread_bytes": 0,
            "edge_armed": False,
        }

    def unregister(self, fd: int) -> None:
        target_fd = _require_non_negative_int(fd, "fd")
        if target_fd not in self._entries:
            raise ValueError(f"fd {target_fd} is not registered")
        del self._entries[target_fd]

    def _get_entry(self, fd: int) -> dict:
        target_fd = _require_non_negative_int(fd, "fd")
        entry = self._entries.get(target_fd)
        if entry is None:
            raise ValueError(f"fd {target_fd} is not registered")
        return entry

    def push_data(self, fd: int, bytes_count: int) -> None:
        amount = _require_positive_int(bytes_count, "bytes_count")
        entry = self._get_entry(fd)
        entry["unread_bytes"] += amount
        entry["edge_armed"] = True

    def read(self, fd: int, max_bytes: int) -> dict:
        limit = _require_positive_int(max_bytes, "max_bytes")
        entry = self._get_entry(fd)
        drained = min(entry["unread_bytes"], limit)
        entry["unread_bytes"] -= drained
        if entry["unread_bytes"] == 0:
            entry["edge_armed"] = False
        return {"drained_bytes": drained, "remaining_bytes": entry["unread_bytes"]}

    def wait(self, max_events: int) -> list[dict]:
        limit = _require_positive_int(max_events, "max_events")
        eligible = sorted(
            (e for e in self._entries.values() if _is_eligible(e)),
            key=lambda e: e["fd"],
        )
        delivered: list[dict] = []
        for entry in eligible[:limit]:
            if entry["trigger_mode"] == "edge":
                entry["edge_armed"] = False
            delivered.append(
                {
                    "fd": entry["fd"],
                    "unread_bytes": entry["unread_bytes"],
                    "trigger_mode": entry["trigger_mode"],
                }
            )

        self._total_ready_scans += len(delivered)
        self._total_poll_equivalent_scans += len(self._entries)
        return delivered

    def stats(self) -> dict:
        ready_count = sum(1 for e in self._entries.values() if _is_eligible(e))
        return {
            "registered_count": len(self._entries),
            "ready_count": ready_count,
            "total_ready_scans": self._total_ready_scans,
            "total_poll_equivalent_scans": self._total_poll_equivalent_scans,
        }
