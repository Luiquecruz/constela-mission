Model each registered socket with `{ fd, triggerMode, unreadBytes, edgeArmed }`. Both `pushData` (sets `edgeArmed = true`) and `wait` (clears `edgeArmed = false` ONLY on returned `'edge'` entries) govern edge-triggered wakeups.

---

Wait eligibility differs cleanly by mode:
- `'level'`: `unreadBytes > 0`
- `'edge'`: `unreadBytes > 0 && edgeArmed`
Notice that a partial `read(fd, k)` after an `'edge'` event was already delivered by `wait()` leaves `unreadBytes > 0` and `edgeArmed = false`, so the next `wait()` does **not** return `fd` until another `pushData(fd, ...)` arrives!

---

Sort eligible entries ascending by `fd`, slice `0 .. maxEvents`, disarm only the returned `'edge'` entries, add `returned.length` to `totalReadyScans`, and add `entries.size` to `totalPollEquivalentScans`.
