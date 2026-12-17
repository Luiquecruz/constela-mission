using System;
using Dojo;

public static class CooperativeSchedulerTests
{
    [Test("multiplexes cooperative tasks across yield slices and async io suspensions")]
    public static void MultiplexesCooperativeTasksAcrossYieldAndIo()
    {
        var sched = new CooperativeScheduler(new SchedulerConfig(10));
        sched.Spawn(
            "req-io",
            new[]
            {
                new CoroutineOp("COMPUTE", Steps: 1),
                new CoroutineOp("AWAIT_IO", WaitTicks: 3),
                new CoroutineOp("COMPUTE", Steps: 1)
            }
        );
        sched.Spawn(
            "fast-yield",
            new[]
            {
                new CoroutineOp("COMPUTE", Steps: 2),
                new CoroutineOp("YIELD"),
                new CoroutineOp("COMPUTE", Steps: 2)
            }
        );
        sched.Spawn("fast-sync", new[] { new CoroutineOp("COMPUTE", Steps: 1) });

        var summary = sched.RunUntilComplete(100);
        Assert.Equal(4, summary.TicksElapsed);
        Assert.Equal(7, summary.TotalComputeSteps);
        Assert.Equal(1, summary.YieldCount);
        Assert.Equal(1, summary.IoSuspensions);
        Assert.SequenceEqual(new[] { "fast-sync", "fast-yield", "req-io" }, summary.CompletedOrder);
        Assert.Equal(0, summary.HoggingTasks.Length);
        Assert.Equal(2, summary.MaxContinuousComputeSteps);
    }

    // beginner mistake: assuming back to back compute steps yield automatically without an explicit yield or async wait
    [Test("detects cpu hogging when consecutive compute operations exceed budget without yielding")]
    public static void DetectsCpuHoggingExceedingBudget()
    {
        var sched = new CooperativeScheduler(new SchedulerConfig(5));
        sched.Spawn(
            "cpu-hog",
            new[]
            {
                new CoroutineOp("COMPUTE", Steps: 4),
                new CoroutineOp("COMPUTE", Steps: 3)
            }
        );
        sched.Spawn(
            "good-peer",
            new[]
            {
                new CoroutineOp("COMPUTE", Steps: 4),
                new CoroutineOp("YIELD"),
                new CoroutineOp("COMPUTE", Steps: 4)
            }
        );

        var summary = sched.RunUntilComplete(50);
        Assert.SequenceEqual(new[] { "cpu-hog" }, summary.HoggingTasks);
        Assert.Equal(7, summary.MaxContinuousComputeSteps);
        Assert.SequenceEqual(new[] { "cpu-hog", "good-peer" }, summary.CompletedOrder);
        Assert.Equal(1, summary.YieldCount);
    }

    [Test("completes trailing io suspension only after its wait ticks elapse")]
    public static void CompletesTrailingIoAfterWaitTicks()
    {
        var sched = new CooperativeScheduler(new SchedulerConfig(10));
        sched.Spawn(
            "tail-io",
            new[]
            {
                new CoroutineOp("COMPUTE", Steps: 1),
                new CoroutineOp("AWAIT_IO", WaitTicks: 4)
            }
        );
        sched.Spawn("immediate", new[] { new CoroutineOp("COMPUTE", Steps: 1) });

        var summary = sched.RunUntilComplete(20);
        Assert.Equal(5, summary.TicksElapsed);
        Assert.SequenceEqual(new[] { "immediate", "tail-io" }, summary.CompletedOrder);
        Assert.Equal(1, summary.IoSuspensions);
    }

    [Test("rejects invalid scheduler configuration, duplicate tasks, invalid ops, and max tick overflow")]
    public static void RejectsInvalidSchedulerInputsAndOverflow()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => new CooperativeScheduler(new SchedulerConfig(0)));

        var sched = new CooperativeScheduler(new SchedulerConfig(5));
        Assert.Throws<ArgumentException>(() => sched.Spawn("  ", new[] { new CoroutineOp("YIELD") }));
        Assert.Throws<ArgumentException>(() => sched.Spawn("a", Array.Empty<CoroutineOp>()));
        Assert.Throws<ArgumentOutOfRangeException>(() => sched.Spawn("b", new[] { new CoroutineOp("COMPUTE", Steps: 0) }));
        sched.Spawn("slow", new[] { new CoroutineOp("AWAIT_IO", WaitTicks: 10) });
        Assert.Throws<InvalidOperationException>(() => sched.Spawn("slow", new[] { new CoroutineOp("YIELD") }));
        Assert.Throws<InvalidOperationException>(() => sched.RunUntilComplete(5));
    }
}
