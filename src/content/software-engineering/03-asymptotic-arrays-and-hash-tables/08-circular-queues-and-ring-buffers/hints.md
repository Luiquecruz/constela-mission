When overwriting a full buffer, `tail` and `head` point to the same oldest slot—remember to advance both `tail = (tail + 1) % capacity` and `head = (head + 1) % capacity` so `head` tracks the new oldest element.

---

Track `size` explicitly (`0 .. capacity`) instead of trying to infer emptiness from `head === tail`.

---

In `snapshot()`, iterate `i` from `0` to `size - 1` reading `buffer[(head + i) % capacity]` so wrap-around elements come out in true FIFO order.
