## Modeling Level-Triggered and Edge-Triggered Wakeups

Separating `unread_bytes` (kernel socket buffer depth) from `edge_armed` (newly arrived interrupt signal) models Linux `EPOLLET` cleanly:

- `push_data` arrives new bytes and raises `edge_armed = True`.
- `wait` collects eligible items in ascending FD order, caps by `max_events`, and sets `edge_armed = False` on every delivered `"edge"` descriptor.
- `read` drains up to `max_bytes`; if bytes remain unread after a partial `read` on an already-delivered `"edge"` descriptor, it does **not** become eligible again until a fresh `push_data` arrives.

## Accounting Kernel Scan Efficiency

Incrementing `total_ready_scans` by `len(delivered)` and `total_poll_equivalent_scans` by `len(entries)` on every `wait` highlights why stateful multiplexers outperform stateless `poll()` when thousands of idle sockets share one loop.
