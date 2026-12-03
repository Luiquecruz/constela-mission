Implement a cooperative coroutine runtime simulator (`CooperativeScheduler`) modeling voluntary yielding (`YIELD`), asynchronous I/O suspension (`AWAIT_IO`), non-preemptive compute slices (`COMPUTE`), and CPU-hogging detection.

Requirements for `CooperativeScheduler(config)`:
- Validate integer `config.hogWarningSteps >= 1`.
- `spawn(taskId, ops)`:
  - Validate non-empty unique string `taskId` and non-empty array `ops`.
  - Valid ops: `{ type: 'COMPUTE', steps }` (`steps >= 1` integer), `{ type: 'YIELD' }`, `{ type: 'AWAIT_IO', waitTicks }` (`waitTicks >= 1` integer).
  - Place task at the back of the initial FIFO runnable queue.
- `runUntilComplete(maxTicks = 1000)` (validate `maxTicks >= 1` integer):
  - Reject if no tasks were spawned? No—if zero tasks were spawned, return zeroed metrics cleanly (`ticksElapsed: 0, ...`). Wait: ensure repeated `runUntilComplete` resets/runs cleanly or starts from `tick = 0` over all pending tasks until every spawned task finishes (`completedOrder.length === totalTasks`).
  - Simulation per tick starting at `tick = 0`:
    1. If `tick >= maxTicks` and pending tasks remain, throw an error (`maxTicks exceeded`).
    2. Wake any I/O-suspended tasks with `readyAtTick <= tick` (ordered by `(readyAtTick, ioSeq)`) onto the FIFO runnable queue.
    3. While the runnable queue is non-empty, pop the front task and run its ops continuously starting with `continuousCompute = 0`:
       - `COMPUTE`: add `steps` to `totalComputeSteps` and `continuousCompute`; update `maxContinuousComputeSteps`; if `continuousCompute > hogWarningSteps` and `taskId` has not yet been recorded in `hoggingTasks`, append `taskId` to `hoggingTasks`. Continue straight to the task's next op **without preemption**.
       - `YIELD`: increment `yieldCount`, advance instruction index, and yield this task's turn—if ops remain, push the task to the back of the current runnable queue (`break` to let other runnable tasks run before returning to this task); otherwise mark task complete (`completedOrder.push(taskId)`).
       - `AWAIT_IO`: increment `ioSuspensions`, advance instruction index, suspend the task into the I/O wait list with `readyAtTick = tick + waitTicks` (even if this was the final op; once `tick + waitTicks` arrives and no ops remain, mark it completed immediately upon waking!).
       - When all ops finish synchronously at the end of a `COMPUTE` sequence, push `taskId` to `completedOrder`.
    4. Increment `tick += 1`.
  - Return `{ ticksElapsed, totalComputeSteps, yieldCount, ioSuspensions, completedOrder, hoggingTasks, maxContinuousComputeSteps }`.
