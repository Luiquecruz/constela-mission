Implement an `EventLoopEngine` simulator in C# modeling ordered macrotask phases (`timers -> io -> check -> close`), bounded microtask draining (`MaxMicrotasksPerTurn`), and two-threshold stream backpressure hysteresis (`LowWaterMark` / `HighWaterMark`).

Define in namespace `Dojo`:
- `public sealed record EventLoopConfig(int MaxMicrotasksPerTurn, int HighWaterMark, int LowWaterMark)`
- `public sealed record ExecutedCallback(string Phase, string Id)`
- `public sealed record WriteStreamResult(int BufferedBytes, bool ApplyBackpressure)`
- `public sealed record ConsumeStreamResult(int DrainedBytes, int BufferedBytes, bool ApplyBackpressure)`
- `public sealed record TickReport(int Tick, ExecutedCallback[] Executed, int MicrotasksRun, bool MicrotaskBudgetHit, int PendingMicrotasks, bool BackpressureActive)`
- Methods on `EventLoopEngine(EventLoopConfig config)`:
  - `void ScheduleTimer(string id, int dueTick)`
  - `void EnqueueIo(string id)`
  - `void EnqueueCheck(string id)`
  - `void EnqueueClose(string id)`
  - `void EnqueueMicrotask(string id)`
  - `WriteStreamResult WriteStream(int bytes)`
  - `ConsumeStreamResult ConsumeStream(int bytes)`
  - `TickReport RunTick(int currentTick)`

Validate `MaxMicrotasksPerTurn >= 1`, `HighWaterMark >= 1`, `0 <= LowWaterMark < HighWaterMark`, non-empty IDs, non-negative ticks, and positive stream byte counts.
