Deletion must replace the slot with a dedicated `TOMBSTONE` state rather than resetting it to `EMPTY`; resetting to `EMPTY` stops future `get` calls before they reach later colliding entries.

---

Check whether `key` already exists along its probe chain (stopping only at `EMPTY` or `slot.psl < dist` in Robin Hood) before reusing an earlier `TOMBSTONE` slot for insertion.

---

Back slots lazily in a `Map<number, Slot>` so large `capacity` tables allocate storage only for occupied and tombstone slots.
