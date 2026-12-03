Model two distinct tables: `fdToOfd` (`fd -> ofdId`) for the process's descriptor slots and `ofds` (`ofdId -> { path, kind, refCount }`) for kernel Open File Descriptions.

---

To allocate the lowest unused FD, scan `i` from `0` up to `softLimit - 1` and pick the first `i` not present in `fdToOfd`. If the loop reaches `softLimit`, throw an `EMFILE` error. Notice that if `fd 0` (`stdin`) is closed manually, the very next `open()` or `dup()` reclaims slot `0`.

---

Lowering `softLimit` via `setrlimit` in POSIX does not close already-open FDs above `newLimit`; it only blocks new `open()`/`dup()` allocations from using slots `>= newLimit`, and causes `lowestFreeFd` to return `null` whenever every slot in `[0, softLimit)` is busy.
