Implement `simulate_mesi(core_count: int, ops: list[dict]) -> dict` in Python modeling MESI cache coherence transitions for one cache line shared across `core_count` cores:

- Each item in `ops` is a dict `{"core": int, "op": "read" | "write"}`.
- Validates `core_count >= 1` (rejecting booleans), list `ops`, valid core indices `0 <= core < core_count`, and string `op` equal to `"read"` or `"write"` (`ValueError` otherwise).
- Initializes all `core_count` cores to `"I"`, `invalidations = 0`, `writebacks = 0`, `bus_transactions = 0`, and applies standard MESI transitions (silent `E -> M` on local write; `writebacks += 1` when an `'M'` peer is read or invalidated; `invalidations += 1` per remote core moved to `'I'`).
- Returns `{"states": states, "invalidations": invalidations, "writebacks": writebacks, "bus_transactions": bus_transactions}`.
