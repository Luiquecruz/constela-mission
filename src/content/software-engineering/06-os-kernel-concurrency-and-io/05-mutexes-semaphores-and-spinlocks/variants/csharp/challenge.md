Implement `Mutex`, `CountingSemaphore`, and `SyncBench.CompareSpinVsSleep` in C#:

- **Records**:
  - `MutexState(string? Owner, IReadOnlyList<string> Waiters)`
  - `SemaphoreState(int Permits, int MaxPermits, IReadOnlyList<string> Waiters)`
  - `SpinVsSleepConfig(double HoldDurationNs, double ContextSwitchNs, double SpinPollNs)`
  - `SpinVsSleepResult(double SpinCpuBurnNs, double SpinWakeupLatencyNs, double SleepCpuBurnNs, double SleepWakeupLatencyNs, string Recommended)`
- **`Mutex`**: `bool TryLock(string threadId)`, `string Lock(string threadId)` (`"acquired"` | `"queued"`), `string? Unlock(string threadId)` (strict owner check, FIFO waiter handoff), `MutexState State()`.
- **`CountingSemaphore(int maxPermits, int initialPermits)`**: `1 <= maxPermits <= 100_000`, `0 <= initialPermits <= maxPermits`; `string Acquire(string threadId)`, `string? Release()` (rejects overflow), `SemaphoreState State()`.
- **`SyncBench.CompareSpinVsSleep(SpinVsSleepConfig config)`**: finite `> 0` fields; `SpinCpuBurnNs = SpinWakeupLatencyNs = Math.Ceiling(HoldDurationNs / SpinPollNs) * SpinPollNs`, `SleepCpuBurnNs = 2.0 * ContextSwitchNs`, `SleepWakeupLatencyNs = HoldDurationNs + SleepCpuBurnNs`, `Recommended = SpinCpuBurnNs < SleepCpuBurnNs ? "spinlock" : "mutex"`.
