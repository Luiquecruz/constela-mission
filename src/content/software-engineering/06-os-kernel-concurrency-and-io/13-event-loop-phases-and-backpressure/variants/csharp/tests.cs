using System;
using Dojo;

public static class EventLoopEngineTests
{
    [Test("executes macrotask phases in libuv order and respects future timer deadlines")]
    public static void ExecutesMacrotaskPhasesInOrder()
    {
        var loop = new EventLoopEngine(new EventLoopConfig(10, 1024, 256));
        loop.EnqueueClose("sock-close");
        loop.EnqueueCheck("immediate-1");
        loop.EnqueueIo("sock-read");
        loop.ScheduleTimer("t-future", 20);
        loop.ScheduleTimer("t-due-b", 10);
        loop.ScheduleTimer("t-due-a", 5);
        loop.EnqueueMicrotask("p1");

        var tick10 = loop.RunTick(10);
        Assert.Equal(10, tick10.Tick);
        Assert.SequenceEqual(
            new[]
            {
                new ExecutedCallback("timers", "t-due-a"),
                new ExecutedCallback("timers", "t-due-b"),
                new ExecutedCallback("microtask", "p1"),
                new ExecutedCallback("io", "sock-read"),
                new ExecutedCallback("check", "immediate-1"),
                new ExecutedCallback("close", "sock-close")
            },
            tick10.Executed
        );
        Assert.Equal(1, tick10.MicrotasksRun);
        Assert.Equal(false, tick10.MicrotaskBudgetHit);

        var tick20 = loop.RunTick(20);
        Assert.SequenceEqual(new[] { new ExecutedCallback("timers", "t-future") }, tick20.Executed);
    }

    [Test("caps runaway microtasks per turn to prevent starvation of subsequent macrotasks")]
    public static void CapsRunawayMicrotasksPerTurn()
    {
        var loop = new EventLoopEngine(new EventLoopConfig(2, 1024, 256));
        loop.ScheduleTimer("heartbeat", 1);
        loop.EnqueueMicrotask("m1");
        loop.EnqueueMicrotask("m2");
        loop.EnqueueMicrotask("m3");
        loop.EnqueueIo("net-packet");

        var first = loop.RunTick(1);
        Assert.SequenceEqual(
            new[]
            {
                new ExecutedCallback("timers", "heartbeat"),
                new ExecutedCallback("microtask", "m1"),
                new ExecutedCallback("microtask", "m2"),
                new ExecutedCallback("io", "net-packet")
            },
            first.Executed
        );
        Assert.Equal(2, first.MicrotasksRun);
        Assert.Equal(true, first.MicrotaskBudgetHit);
        Assert.Equal(1, first.PendingMicrotasks);

        var second = loop.RunTick(2);
        Assert.SequenceEqual(new[] { new ExecutedCallback("microtask", "m3") }, second.Executed);
        Assert.Equal(false, second.MicrotaskBudgetHit);
        Assert.Equal(0, second.PendingMicrotasks);
    }

    // beginner mistake: clearing stream backpressure immediately below high water mark instead of waiting for low water mark hysteresis
    [Test("maintains stream backpressure hysteresis until buffer drains down to low water mark")]
    public static void MaintainsStreamBackpressureHysteresis()
    {
        var loop = new EventLoopEngine(new EventLoopConfig(5, 1000, 300));

        Assert.Equal(new WriteStreamResult(600, false), loop.WriteStream(600));
        Assert.Equal(new WriteStreamResult(1000, true), loop.WriteStream(400));

        Assert.Equal(new ConsumeStreamResult(400, 600, true), loop.ConsumeStream(400));
        Assert.Equal(new ConsumeStreamResult(300, 300, false), loop.ConsumeStream(300));
        Assert.Equal(new ConsumeStreamResult(300, 0, false), loop.ConsumeStream(500));
    }

    [Test("rejects invalid engine configuration and negative tick or empty callback inputs")]
    public static void RejectsInvalidConfigAndInputs()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => new EventLoopEngine(new EventLoopConfig(0, 100, 10)));
        Assert.Throws<ArgumentOutOfRangeException>(() => new EventLoopEngine(new EventLoopConfig(4, 100, 100)));

        var loop = new EventLoopEngine(new EventLoopConfig(4, 100, 20));
        Assert.Throws<ArgumentException>(() => loop.ScheduleTimer(" ", 1));
        Assert.Throws<ArgumentOutOfRangeException>(() => loop.ScheduleTimer("t", -1));
        Assert.Throws<ArgumentOutOfRangeException>(() => loop.WriteStream(0));
        Assert.Throws<ArgumentOutOfRangeException>(() => loop.ConsumeStream(0));
        Assert.Throws<ArgumentOutOfRangeException>(() => loop.RunTick(-5));
    }
}
