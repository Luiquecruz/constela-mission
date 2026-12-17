Implement an `EventLoopEngine` simulator modeling ordered macrotask phases (`timers -> io -> check -> close`), bounded microtask draining (`maxMicrotasksPerTurn`), and two-threshold stream backpressure hysteresis (`lowWaterMark` / `highWaterMark`).

Requirements for `EventLoopEngine(config)`:
- Validate integers: `maxMicrotasksPerTurn >= 1`, `highWaterMark >= 1`, `0 <= lowWaterMark < highWaterMark`.
- Enqueue APIs (reject empty/whitespace `id`, and negative `dueTick`):
  - `scheduleTimer(id, dueTick)`
  - `enqueueIo(id)`
  - `enqueueCheck(id)`
  - `enqueueClose(id)`
  - `enqueueMicrotask(id)`
- Backpressure APIs (validate positive integer `bytes`):
  - `writeStream(bytes)`: Add `bytes` to `bufferedBytes`; if `bufferedBytes >= highWaterMark`, set `backpressureActive = true`. Return `{ bufferedBytes, applyBackpressure }`.
  - `consumeStream(bytes)`: Drain `drainedBytes = min(bufferedBytes, bytes)` from `bufferedBytes`; clear `backpressureActive = false` **only when** `bufferedBytes <= lowWaterMark`. Return `{ drainedBytes, bufferedBytes, applyBackpressure }`.
- `runTick(currentTick)` (validate `currentTick >= 0` integer):
  - Process phases in order: `timers` (all scheduled timers with `dueTick <= currentTick`, ordered ascending by `(dueTick, insertionSeq)`), `io`, `check`, `close`.
  - Run a microtask checkpoint after each of the 4 phases (draining from the microtask FIFO while `microtasksRun < maxMicrotasksPerTurn`). If the microtask queue is still non-empty once the per-turn budget is exhausted, set `microtaskBudgetHit = true` and leave remaining microtasks queued for subsequent ticks.
  - Record each executed callback `{ phase, id }` (`'timers' | 'io' | 'check' | 'close' | 'microtask'`) in `executed`.
  - Return `{ tick: currentTick, executed, microtasksRun, microtaskBudgetHit, pendingMicrotasks, backpressureActive }`.
