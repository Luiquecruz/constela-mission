Track four macrotask queues (`timers`, `io`, `check`, `close`), one FIFO `microtasks` queue, `bufferedBytes`, and boolean `backpressureActive`. On `scheduleTimer(id, dueTick)`, store `{ id, dueTick, seq }` so ties at equal `dueTick` preserve deterministic FIFO arrival order.

---

Inside `runTick(currentTick)`, only timers whose `dueTick <= currentTick` are due now; timers scheduled for a future tick (`dueTick > currentTick`) stay untouched in the timer list.

---

For stream backpressure hysteresis:
- `writeStream`: set `backpressureActive = true` when `bufferedBytes >= highWaterMark`.
- `consumeStream`: ONLY clear `backpressureActive = false` when `bufferedBytes <= lowWaterMark`! Never clear it simply because `bufferedBytes < highWaterMark`.
