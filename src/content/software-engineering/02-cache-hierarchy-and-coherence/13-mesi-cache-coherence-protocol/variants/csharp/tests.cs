using Dojo;

public static class MesiSimulatorTests
{
    [Test("transitions from invalid to exclusive and silently upgrades to modified")]
    public static void TransitionsInvalidToExclusiveAndModified()
    {
        var report = MesiSimulator.Simulate(2, new[] { new CoreOp(0, "read"), new CoreOp(0, "write") });
        Assert.SequenceEqual(new[] { "M", "I" }, report.States);
        Assert.Equal(0, report.Invalidations);
        Assert.Equal(0, report.Writebacks);
        Assert.Equal(1, report.BusTransactions);
    }

    [Test("downgrades exclusive lines to shared when another core reads")]
    public static void DowngradesExclusiveToShared()
    {
        var report = MesiSimulator.Simulate(3, new[] { new CoreOp(0, "read"), new CoreOp(1, "read") });
        Assert.SequenceEqual(new[] { "S", "S", "I" }, report.States);
        Assert.Equal(0, report.Invalidations);
        Assert.Equal(0, report.Writebacks);
        Assert.Equal(2, report.BusTransactions);
    }

    [Test("flushes modified data before sharing on a remote read")]
    public static void FlushesModifiedOnRemoteRead()
    {
        var report = MesiSimulator.Simulate(2, new[] { new CoreOp(0, "write"), new CoreOp(1, "read") });
        Assert.SequenceEqual(new[] { "S", "S" }, report.States);
        Assert.Equal(0, report.Invalidations);
        Assert.Equal(1, report.Writebacks);
        Assert.Equal(2, report.BusTransactions);
    }

    // beginner mistake: forgetting to invalidate every other Shared core on a write upgrade (leaving stale S copies)
    [Test("invalidates all other sharers on a write upgrade")]
    public static void InvalidatesAllOtherSharers()
    {
        var report = MesiSimulator.Simulate(
            3,
            new[]
            {
                new CoreOp(0, "read"),
                new CoreOp(1, "read"),
                new CoreOp(2, "read"),
                new CoreOp(1, "write"),
            });
        Assert.SequenceEqual(new[] { "I", "M", "I" }, report.States);
        Assert.Equal(2, report.Invalidations);
        Assert.Equal(0, report.Writebacks);
        Assert.Equal(4, report.BusTransactions);
    }

    [Test("rejects out-of-range cores and unknown memory operations")]
    public static void RejectsInvalidInputs()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => MesiSimulator.Simulate(0, Array.Empty<CoreOp>()));
        Assert.Throws<ArgumentOutOfRangeException>(() => MesiSimulator.Simulate(2, new[] { new CoreOp(2, "read") }));
        Assert.Throws<ArgumentException>(() => MesiSimulator.Simulate(2, new[] { new CoreOp(0, "flush") }));
    }
}
