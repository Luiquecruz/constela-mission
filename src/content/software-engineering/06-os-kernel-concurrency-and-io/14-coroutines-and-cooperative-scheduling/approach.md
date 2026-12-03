## Cooperative Turn Execution Loop

At each virtual tick `tick = 0, 1, ...`:

1. Move every suspended task whose `readyAtTick <= tick` (sorted by `(readyAtTick, ioSeq)`) onto `runnable`. Any task woken with `opIndex === ops.length` (its final op was `AWAIT_IO`) completes immediately.
2. Pop tasks FIFO from `runnable`:
   - `COMPUTE` runs synchronously without yielding, accumulating `continuousCompute` and flagging `taskId` into `hoggingTasks` once `continuousCompute > hogWarningSteps`.
   - `YIELD` increments `yieldCount`, pauses the task's slice, and re-enqueues it at the tail of `runnable` if ops remain.
   - `AWAIT_IO` increments `ioSuspensions` and moves the task into `ioWaiting` scheduled for `tick + waitTicks`.
3. Advance `tick += 1` until all spawned tasks complete (throwing if `tick >= maxTicks`).
