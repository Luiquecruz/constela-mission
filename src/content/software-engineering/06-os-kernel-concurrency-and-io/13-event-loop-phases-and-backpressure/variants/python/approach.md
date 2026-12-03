## Phase Dispatch + Microtask Budget

Each tick processes `timers -> drain_microtasks -> io -> drain_microtasks -> check -> drain_microtasks -> close -> drain_microtasks`. Because `drain_microtasks` stops once `microtasks_run == max_microtasks_per_turn`, remaining microtasks stay at the head of the `deque` (`microtask_budget_hit = len(microtasks) > 0`), ensuring timers and network I/O still run on future ticks.

## Hysteresis Band

`write_stream` sets `backpressure_active = True` once `buffered_bytes >= high_water_mark`; `consume_stream` resets it to `False` only when `buffered_bytes <= low_water_mark`.
