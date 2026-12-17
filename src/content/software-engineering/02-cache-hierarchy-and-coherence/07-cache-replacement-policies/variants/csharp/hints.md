Use a `List<int>` ordered from eviction victim (index `0`) to newest (end) so eviction removes index `0` and insertion appends to the tail.

---

On a hit, only `"lru"` moves the found tag to the end of the list; `"fifo"` leaves the list untouched.

---

Validate `ArgumentNullException.ThrowIfNull(tags)`, `ways >= 1`, `policy is "lru" or "fifo"`, and every tag `>= 0`.
