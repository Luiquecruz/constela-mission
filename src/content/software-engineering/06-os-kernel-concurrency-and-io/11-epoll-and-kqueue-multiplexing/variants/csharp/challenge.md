Implement a stateful kernel I/O multiplexer simulator (`EpollSimulator`) in C# modeling `epoll_ctl` registration, **Level-Triggered (LT)** vs. **Edge-Triggered (ET)** delivery, and $O(K_{\text{ready}})$ vs. $O(N_{\text{registered}})$ scan accounting.

Define in namespace `Dojo`:
- `public sealed record ReadyEvent(int Fd, int UnreadBytes, string TriggerMode)`
- `public sealed record ReadResult(int DrainedBytes, int RemainingBytes)`
- `public sealed record EpollStats(int RegisteredCount, int ReadyCount, int TotalReadyScans, int TotalPollEquivalentScans)`
- `void Register(int fd, string triggerMode = "level")`: Validate non-negative `fd`, `"level"` or `"edge"` mode, and no duplicate registration.
- `void Unregister(int fd)`: Remove `fd` or throw if missing.
- `void PushData(int fd, int bytes)`: Validate positive `bytes`, add `UnreadBytes += bytes`, and arm `EdgeArmed = true`.
- `ReadResult Read(int fd, int maxBytes)`: Validate positive `maxBytes`, drain `min(UnreadBytes, maxBytes)`, clear `EdgeArmed` if `UnreadBytes == 0`, and return `ReadResult`.
- `ReadyEvent[] Wait(int maxEvents)`: Validate positive `maxEvents`, sort eligible entries ascending by `Fd` (`"level"`: `UnreadBytes > 0`; `"edge"`: `UnreadBytes > 0 && EdgeArmed`), deliver up to `maxEvents` events, disarm `EdgeArmed = false` on delivered `"edge"` entries, increment `TotalReadyScans += events.Length` and `TotalPollEquivalentScans += registeredCount`, and return the array.
- `EpollStats Stats()`: Return current registered count, currently eligible ready count, and cumulative scan totals.
