When overwriting a full buffer, `tail` and `head` both point to the oldest element—advance both `(tail + 1) % capacity` and `(head + 1) % capacity` so `head` points to the new oldest entry.

---

Use `isinstance(v, bool)` guards on `capacity` and queued integer values in Python.

---

Build `snapshot()` by stepping `i` from `0` to `size - 1` at `(head + i) % capacity`.
