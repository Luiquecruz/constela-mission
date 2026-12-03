Represent `residentTags` as an array ordered from eviction victim (index `0`) to newest (last index), so evicting always removes index `0` and inserting always pushes to the end.

---

The sole difference between `'lru'` and `'fifo'` happens on a cache **hit**: `'lru'` moves the hit tag to the end of `residentTags`, whereas `'fifo'` leaves `residentTags` untouched.

---

Check `Array.isArray(tags)`, `!(i in tags)`, `Number.isSafeInteger(tag) && tag >= 0`, `Number.isSafeInteger(ways) && ways >= 1`, and `policy === 'lru' || policy === 'fifo'` before simulating.
