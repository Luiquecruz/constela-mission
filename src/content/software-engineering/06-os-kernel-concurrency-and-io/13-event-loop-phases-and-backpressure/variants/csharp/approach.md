## Phase Ordering and Microtask Budgeting

`RunTick(currentTick)` walks `timers -> drain microtasks -> io -> drain microtasks -> check -> drain microtasks -> close -> drain microtasks`. A shared `microtasksRun` counter stops microtask draining cleanly at `_maxMicrotasksPerTurn` so starving loops never lock out subsequent macrotask phases on the next tick.

## Hysteresis Band

Keeping `_backpressureActive` asserted across partial drains inside `(_lowWaterMark, _highWaterMark)` prevents producer pause/resume oscillation on small downstream socket writes.
