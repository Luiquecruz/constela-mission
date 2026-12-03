When overwriting a full ring buffer, `tail` and `head` both reference the oldest item—advance both `(tail + 1) % Capacity` and `(head + 1) % Capacity`.

---

Maintain an explicit `_size` field alongside `_head` and `_tail` so empty (`0`) and full (`Capacity`) are unambiguous without sacrificing a slot.

---

Build `Snapshot()` into a `List<int>(Size)` by reading `_buffer[(_head + i) % Capacity]` for `i = 0 .. Size - 1`.
