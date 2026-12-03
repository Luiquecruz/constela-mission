using System;

namespace Dojo
{
    public sealed record CoroutineOp(string Type, int Steps = 0, int WaitTicks = 0);

    public sealed record SchedulerConfig(int HogWarningSteps);

    public sealed record SimulationSummary(
        int TicksElapsed,
        int TotalComputeSteps,
        int YieldCount,
        int IoSuspensions,
        string[] CompletedOrder,
        string[] HoggingTasks,
        int MaxContinuousComputeSteps
    );

    public sealed class CooperativeScheduler
    {
        public CooperativeScheduler(SchedulerConfig config)
        {
            throw new NotImplementedException("TODO: implement CooperativeScheduler");
        }

        public void Spawn(string taskId, CoroutineOp[] ops)
        {
            throw new NotImplementedException("TODO: implement Spawn");
        }

        public SimulationSummary RunUntilComplete(int maxTicks = 1000)
        {
            throw new NotImplementedException("TODO: implement RunUntilComplete");
        }
    }
}
