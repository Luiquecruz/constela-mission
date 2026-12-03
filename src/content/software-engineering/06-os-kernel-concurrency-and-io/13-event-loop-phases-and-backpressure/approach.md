## Phase Execution With Microtask Checkpoints

Within `runTick(currentTick)`:

1. Filter due timers (`dueTick <= currentTick`), sort by `(dueTick, seq)`, emit each `{ phase: 'timers', id }`, then drain microtasks up to remaining `maxMicrotasksPerTurn` budget.
2. Drain `io` FIFO completely, then drain remaining microtask budget.
3. Drain `check` FIFO completely, then drain remaining microtask budget.
4. Drain `close` FIFO completely, then drain remaining microtask budget.

If any microtasks remain unrun when the turn ends (`pendingMicrotasks > 0`), `microtaskBudgetHit` reports `true` and macrotask phases remain responsive on the next tick.

## Hysteresis Band on Stream Buffers

`backpressureActive` latches to `true` at `bufferedBytes >= highWaterMark` and stays `true` through partial drains inside `(lowWaterMark, highWaterMark)`, unlatching only at `bufferedBytes <= lowWaterMark`.
