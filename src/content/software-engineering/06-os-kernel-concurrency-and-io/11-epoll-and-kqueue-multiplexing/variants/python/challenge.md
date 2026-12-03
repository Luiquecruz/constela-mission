Implement a stateful kernel I/O multiplexer simulator (`EpollSimulator`) in Python modeling `epoll_ctl` registration, interrupt-driven readiness, **Level-Triggered (LT)** vs. **Edge-Triggered (ET)** notifications, and $O(K_{\text{ready}})$ vs. $O(N_{\text{registered}})$ scan accounting.

Requirements for `EpollSimulator`:
- `register(fd: int, trigger_mode: str = "level") -> None`: Validate non-bool non-negative integer `fd`, `trigger_mode in {"level", "edge"}`, and reject duplicate registration (`ValueError`).
- `unregister(fd: int) -> None`: Remove registered `fd`; raise `ValueError` if not registered.
- `push_data(fd: int, bytes_count: int) -> None`: Validate positive integer `bytes_count`, add to `unread_bytes`, and set `edge_armed = True`.
- `read(fd: int, max_bytes: int) -> dict`: Drain up to `max_bytes` from `unread_bytes`, clear `edge_armed` if `unread_bytes` hits `0`, and return `{"drained_bytes": int, "remaining_bytes": int}`.
- `wait(max_events: int) -> list[dict]`: Validate positive integer `max_events`, collect eligible FDs sorted ascending by `fd` (`"level"`: `unread_bytes > 0`; `"edge"`: `unread_bytes > 0 and edge_armed`), take at most `max_events` events `{"fd": int, "unread_bytes": int, "trigger_mode": str}`, disarm `edge_armed = False` on delivered `"edge"` entries, add `len(events)` to `total_ready_scans` and `registered_count` to `total_poll_equivalent_scans`, and return `events`.
- `stats() -> dict`: Return `{"registered_count": int, "ready_count": int, "total_ready_scans": int, "total_poll_equivalent_scans": int}`.
