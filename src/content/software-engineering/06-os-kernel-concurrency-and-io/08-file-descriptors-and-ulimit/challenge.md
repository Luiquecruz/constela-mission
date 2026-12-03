Implement a per-process POSIX file descriptor table simulator (`FileDescriptorTable`) enforcing `ulimit` soft/hard limits, lowest-unused FD allocation, and shared Open File Description (OFD) reference counting across `dup()` and `close()`.

Requirements:
- Initialize with `softLimit` and `hardLimit` (`3 <= softLimit <= hardLimit <= 65536`), reserving standard descriptors `0` (`stdin`), `1` (`stdout`), and `2` (`stderr`) backed by their own initial OFDs (`refCount = 1`).
- `open(path, kind = 'file')`: Allocate the **lowest unused integer FD** strictly below `softLimit` pointing to a newly created OFD (`refCount = 1`). Throw an error if no FD `< softLimit` is available (`EMFILE`).
- `dup(oldFd)`: Validate `oldFd` is currently open, allocate the **lowest unused FD** `< softLimit` pointing to the **same shared OFD** (incrementing its `refCount`), and return the new FD. Throw `EMFILE` if no FD `< softLimit` is free.
- `close(fd)`: Validate `fd` is currently open, remove `fd` from the process table, decrement its OFD `refCount`, and release the OFD when `refCount` reaches `0`. Return `{ closedFd, underlyingReleased }`.
- `setSoftLimit(newLimit)`: Validate `3 <= newLimit <= hardLimit` and update `softLimit` (mirroring POSIX `setrlimit`: already-open descriptors above `newLimit` remain open until closed, while new allocations check slots `< newLimit`).
- `stats()`: Return `{ softLimit, hardLimit, openFdCount, activeOfdCount, lowestFreeFd }` (`lowestFreeFd` is `null` if every slot in `[0, softLimit)` is open).
