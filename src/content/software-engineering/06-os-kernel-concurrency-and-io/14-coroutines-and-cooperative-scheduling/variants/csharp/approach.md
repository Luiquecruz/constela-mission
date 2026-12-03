## Cooperative Tick Simulation

Every tick starts by waking I/O tasks whose `ReadyAtTick <= tick` sorted by `(ReadyAtTick, IoSeq)`. Each popped runnable task executes `COMPUTE` steps synchronously until hitting `YIELD` (re-enqueues to tail of runnable queue), `AWAIT_IO` (suspends to `tick + WaitTicks`), or reaching the end of its operation list. Consecutive `COMPUTE` ops without a yield/await accumulate toward `HogWarningSteps`.
