When a task pops from the runnable queue, loop over its remaining operations until it hits `YIELD`, `AWAIT_IO`, or completes its final operation. Only `YIELD` and `AWAIT_IO` reset `continuousCompute`—consecutive `COMPUTE` ops inside one turn accumulate together!

---

When a coroutine finishes its operations and its final op was `AWAIT_IO`, keep it suspended until `tick + waitTicks` arrives; once woken with `opIndex === ops.length`, record it in `completedOrder` immediately before draining other woken work.

---

Track `hoggedSet` so `hoggingTasks` records each offending `taskId` at most once in the exact order first detected (`continuousCompute > hogWarningSteps`).
