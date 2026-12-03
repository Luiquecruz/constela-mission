Implement a cooperative coroutine runtime simulator (`CooperativeScheduler`) in C# modeling voluntary yielding (`YIELD`), asynchronous I/O suspension (`AWAIT_IO`), non-preemptive compute slices (`COMPUTE`), and CPU-hogging detection.

Define in namespace `Dojo`:
- `public sealed record CoroutineOp(string Type, int Steps = 0, int WaitTicks = 0)`
- `public sealed record SchedulerConfig(int HogWarningSteps)`
- `public sealed record SimulationSummary(int TicksElapsed, int TotalComputeSteps, int YieldCount, int IoSuspensions, string[] CompletedOrder, string[] HoggingTasks, int MaxContinuousComputeSteps)`
- `CooperativeScheduler(SchedulerConfig config)`: Validate `HogWarningSteps >= 1`.
- `void Spawn(string taskId, CoroutineOp[] ops)`: Validate non-empty unique `taskId`, non-empty `ops`, `"COMPUTE"` (`Steps >= 1`), `"YIELD"`, and `"AWAIT_IO"` (`WaitTicks >= 1`).
- `SimulationSummary RunUntilComplete(int maxTicks = 1000)`: Simulate from tick `0`, waking I/O tasks with `ReadyAtTick <= tick` ordered by `(ReadyAtTick, IoSeq)`, running tasks FIFO through `COMPUTE` ops continuously until `YIELD`, `AWAIT_IO`, or completion. Throw `InvalidOperationException` if `maxTicks` is exceeded before completion.
