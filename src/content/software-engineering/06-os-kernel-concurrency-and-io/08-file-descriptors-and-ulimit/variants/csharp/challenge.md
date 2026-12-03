Implement a per-process POSIX file descriptor table simulator (`FileDescriptorTable`) in C# enforcing `ulimit` soft/hard limits, lowest-unused FD allocation, and shared Open File Description (OFD) reference counting across `Dup` and `Close`.

Define in namespace `Dojo`:
- `public sealed record CloseResult(int ClosedFd, bool UnderlyingReleased)`
- `public sealed record FdTableStats(int SoftLimit, int HardLimit, int OpenFdCount, int ActiveOfdCount, int? LowestFreeFd)`
- `FileDescriptorTable(int softLimit, int hardLimit)`: Validate `3 <= softLimit <= hardLimit <= 65536` (`ArgumentOutOfRangeException`) and reserve FDs `0`, `1`, and `2` (`stdin`, `stdout`, `stderr`) each backed by its own OFD (`refCount = 1`).
- `int Open(string path, string kind = "file")`: Validate non-empty `path` and `kind` in `{"file", "socket", "pipe", "tty"}`, allocate lowest free FD `< softLimit` pointing to a new OFD (`refCount = 1`), and throw `InvalidOperationException` on `EMFILE`.
- `int Dup(int oldFd)`: Validate `oldFd` is open, find the lowest free FD `< softLimit`, share the existing OFD (`refCount++`), and return the new FD.
- `CloseResult Close(int fd)`: Validate `fd` is open, remove it, decrement its OFD `refCount`, release the OFD when `refCount == 0`, and return `CloseResult`.
- `void SetSoftLimit(int newLimit)`: Enforce `3 <= newLimit <= hardLimit` without forcefully closing high descriptors.
- `FdTableStats Stats()`: Return current counts and `LowestFreeFd` (`null` if `[0, SoftLimit)` are all busy).
