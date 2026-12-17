Add `neighbor` to `marked: set[str]` BEFORE pushing onto the traversal `deque` so cycles `A <-> B` or self-loops never spin infinitely.

---

Allocate a fresh `marked = set()` inside every `collect()` call so unrooted objects from earlier cycles sweep cleanly.

---

Sort both `reclaimed_ids` and `live_ids()` using `sorted(...)` and reject `bool` values on `size_bytes`.
