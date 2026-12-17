using System;
using Dojo;

public static class MarkSweepCollectorTests
{
    [Test("preserves objects reachable from roots and reclaims unreachable islands")]
    public static void PreservesReachableAndReclaimsUnreachable()
    {
        var gc = new MarkSweepCollector();
        gc.Allocate("rootObj", 100);
        gc.Allocate("child", 200);
        gc.Allocate("deadLeaf", 50);

        gc.AddRoot("rootObj");
        gc.AddReference("rootObj", "child");

        var res = gc.Collect();
        Assert.Equal(2, res.MarkedCount);
        Assert.Equal(1, res.SweptCount);
        Assert.Equal(50, res.ReclaimedBytes);
        Assert.Equal(300, res.LiveBytes);
        Assert.SequenceEqual(new[] { "deadLeaf" }, res.ReclaimedIds);
        Assert.SequenceEqual(new[] { "child", "rootObj" }, gc.LiveIds());
    }

    // beginner mistake: traversing cyclic graphs without checking the visited mark set before pushing neighbors
    [Test("collects unreachable reference cycles without looping infinitely")]
    public static void CollectsCyclesSafely()
    {
        var gc = new MarkSweepCollector();
        gc.Allocate("anchor", 64);
        gc.Allocate("cycB", 128);
        gc.Allocate("cycA", 256);

        gc.AddRoot("anchor");
        gc.AddReference("anchor", "cycA");
        gc.AddReference("cycA", "cycB");
        gc.AddReference("cycB", "cycA");
        gc.AddReference("cycB", "cycB");

        Assert.Equal(0, gc.Collect().SweptCount);

        gc.RemoveReference("anchor", "cycA");
        var sweep = gc.Collect();
        Assert.Equal(1, sweep.MarkedCount);
        Assert.Equal(2, sweep.SweptCount);
        Assert.Equal(384, sweep.ReclaimedBytes);
        Assert.Equal(64, sweep.LiveBytes);
        Assert.SequenceEqual(new[] { "cycA", "cycB" }, sweep.ReclaimedIds);
    }

    [Test("clears mark bits between cycles so newly unrooted objects are swept")]
    public static void ClearsMarksBetweenCycles()
    {
        var gc = new MarkSweepCollector();
        gc.Allocate("session", 500);
        gc.AddRoot("session");

        Assert.Equal(1, gc.Collect().MarkedCount);
        gc.RemoveRoot("session");

        var second = gc.Collect();
        Assert.Equal(0, second.MarkedCount);
        Assert.Equal(1, second.SweptCount);
        Assert.Equal(500, second.ReclaimedBytes);
        Assert.Equal(0, second.LiveBytes);
        Assert.SequenceEqual(new[] { "session" }, second.ReclaimedIds);
        Assert.SequenceEqual(Array.Empty<string>(), gc.LiveIds());
    }

    [Test("rejects invalid object sizes, duplicate allocations, and unknown identifiers")]
    public static void RejectsInvalidInputs()
    {
        var gc = new MarkSweepCollector();
        gc.Allocate("x", 16);
        Assert.Throws<ArgumentException>(() => gc.Allocate("x", 16));
        Assert.Throws<ArgumentOutOfRangeException>(() => gc.Allocate("bad", 0));
        Assert.Throws<ArgumentException>(() => gc.AddRoot("missing"));
        Assert.Throws<ArgumentException>(() => gc.AddReference("x", "missing"));
    }
}
