Implement a per-process POSIX file descriptor table simulator (`FileDescriptorTable`) in Python enforcing `ulimit` soft/hard limits, lowest-unused FD allocation, and shared Open File Description (OFD) reference counting across `dup()` and `close()`.

Requirements for `FileDescriptorTable(soft_limit: int, hard_limit: int)`:
- Reject booleans or non-integers (`TypeError`/`ValueError`), enforce `3 <= soft_limit <= hard_limit <= 65536`, and pre-populate FDs `0` (`stdin`), `1` (`stdout`), and `2` (`stderr`) backed by separate OFDs (`refCount = 1`).
- `open(path: str, kind: str = "file") -> int`: Validate non-empty `path` and `kind in {"file", "socket", "pipe", "tty"}`, allocate the lowest unused integer FD `< soft_limit` mapped to a new OFD (`refCount = 1`), and return it (raise `OSError` or `ValueError` on `EMFILE`).
- `dup(old_fd: int) -> int`: Validate `old_fd` is open, allocate the lowest unused FD `< soft_limit` pointing to the same OFD (incrementing `refCount`), and return the new FD.
- `close(fd: int) -> dict`: Validate `fd` is open, remove it, decrement its OFD `refCount`, release the OFD if `refCount == 0`, and return `{"closed_fd": int, "underlying_released": bool}`.
- `set_soft_limit(new_limit: int) -> None`: Enforce `3 <= new_limit <= hard_limit` without closing higher existing FDs.
- `stats() -> dict`: Return `{"soft_limit": int, "hard_limit": int, "open_fd_count": int, "active_ofd_count": int, "lowest_free_fd": int | None}`.
