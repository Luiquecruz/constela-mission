Implement `Mutex`, `CountingSemaphore`, and `compareSpinVsSleep(config)` in TypeScript:

1. **`Mutex`**:
   - `tryLock(threadId: string): boolean` — validate non-empty trimmed `threadId`; reject if already owner or already waiting; acquire (`true`) if unlocked else `false` (no queueing).
   - `lock(threadId: string): 'acquired' | 'queued'` — validate `threadId`; reject if already owner or waiting; acquire immediately if unlocked else enqueue FIFO and return `'queued'`.
   - `unlock(threadId: string): string | null` — reject if caller is NOT current owner; pop next FIFO waiter to become new `owner` and return its ID (or set `owner = null` and return `null` if queue empty).
   - `state(): { owner: string | null; waiters: string[] }`.

2. **`CountingSemaphore`**:
   - `constructor(maxPermits: number, initialPermits: number)` — integer `1 <= maxPermits <= 100_000`, `0 <= initialPermits <= maxPermits`.
   - `acquire(threadId: string): 'acquired' | 'queued'` — validate `threadId`; reject if already waiting in queue; decrement permit (`'acquired'`) if `permits > 0` else enqueue FIFO (`'queued'`).
   - `release(): string | null` — if FIFO waiters exist, hand off directly to first waiter and return its ID (`permits` unchanged); else reject if `permits >= maxPermits`; else increment `permits` and return `null`.
   - `state(): { permits: number; maxPermits: number; waiters: string[] }`.

3. **`compareSpinVsSleep(config: { holdDurationNs: number; contextSwitchNs: number; spinPollNs: number })`**:
   - Validate all three finite numbers `> 0`.
   - `spinCpuBurnNs = Math.ceil(holdDurationNs / spinPollNs) * spinPollNs`, `spinWakeupLatencyNs = spinCpuBurnNs`.
   - `sleepCpuBurnNs = 2 * contextSwitchNs`, `sleepWakeupLatencyNs = holdDurationNs + 2 * contextSwitchNs`.
   - `recommended = spinCpuBurnNs < sleepCpuBurnNs ? 'spinlock' : 'mutex'`.
