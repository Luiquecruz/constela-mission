1. Store slots lazily in `_slots: dict[int, ...]` distinguishing missing (`EMPTY`), `"tombstone"`, and `(key, value, psl)`.
2. Write a shared probe lookup method scanning from `home` across tombstones and stopping at `EMPTY` or `slot_psl < dist` under `"robin-hood"`.
3. Implement `insert`, `get`, `delete`, and `stats` with full type/full-table validation.
