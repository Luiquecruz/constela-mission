1. Represent slots lazily in `Dictionary<int, Slot>` distinguishing `EMPTY`, `Tombstone`, and `Occupied(Key, Value, Psl)`.
2. Write a shared probe helper handling tombstone tracking, `capacity`-bounded scanning, duplicate key matching, and Robin Hood `Psl < dist` early stopping when the invariant holds.
3. Implement `Insert`, `Get`, `Delete`, and `Stats` with validation for null keys/values and full-table insertion errors.
