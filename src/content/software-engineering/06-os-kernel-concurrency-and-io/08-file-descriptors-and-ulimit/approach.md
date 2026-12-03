## Separating FD Slots From Open File Descriptions

Storing `fdToOfd` separately from `ofds` mirrors the real Linux kernel (`struct files_struct` vs. `struct file`):

1. Constructor pre-populates FDs `0`, `1`, and `2` (`stdin`, `stdout`, `stderr`), each owning an OFD with `refCount = 1`.
2. `open(path, kind)` searches `0 .. softLimit - 1` for the lowest free slot `fd`, creates a new OFD with `refCount = 1`, binds `fd -> ofdId`, and returns `fd`.
3. `dup(oldFd)` finds the lowest free slot `< softLimit`, binds `newFd -> fdToOfd[oldFd]`, and increments `ofd.refCount += 1`.
4. `close(fd)` removes `fd`, decrements `ofd.refCount`, and deletes the OFD only when `ofd.refCount === 0` (`underlyingReleased = true`).

## Handling Soft Limit Changes (`setrlimit`)

`setSoftLimit(newLimit)` enforces `3 <= newLimit <= hardLimit` without forcefully closing high FDs. Because lowest-free search bounds strictly at `softLimit`, subsequent allocations fail with `EMFILE` once `[0, softLimit)` slots are full, while `close()` on high FDs still cleanly frees and releases their OFDs.
