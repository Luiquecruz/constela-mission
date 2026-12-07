Deletion must replace the slot with a dedicated `TOMBSTONE` state rather than resetting it to `EMPTY`; resetting to `EMPTY` stops future `get` calls before they reach later colliding entries.

---

Check whether `key` already exists along its probe chain (stopping at `EMPTY`, after `capacity` steps, or at `slot.psl < dist` when no tombstone has been reused in Robin Hood) before inserting at a `TOMBSTONE` slot.

---

Back slots lazily in a `Map<number, Slot>` so large `capacity` tables allocate storage only for occupied and tombstone slots.
