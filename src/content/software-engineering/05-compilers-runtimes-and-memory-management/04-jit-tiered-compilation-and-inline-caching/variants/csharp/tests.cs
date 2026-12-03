using System;
using System.Collections.Generic;
using Dojo;

public static class JitProfilerTests
{
    private static readonly JitConfig BaseConfig = new(2, 4, 3, 50.0, 15.0, 3.0, 1.0, 6.0, 25.0, 100.0);

    [Test("promotes stable hot loops through baseline and optimizing tiers with monomorphic caching")]
    public static void PromotesStableHotLoops()
    {
        var events = new List<CallEvent>();
        for (int i = 0; i < 6; i++)
        {
            events.Add(new CallEvent("Point2D", true));
        }
        var res = JitProfiler.SimulateJitAndIc(BaseConfig, events);

        Assert.Equal("optimized", res.FinalTier);
        Assert.Equal("monomorphic", res.IcState);
        Assert.Equal(1, res.UniqueShapeCount);
        Assert.Equal(6, res.TotalCalls);
        Assert.Equal(1, res.BaselineCompiles);
        Assert.Equal(1, res.OptimizedCompiles);
        Assert.Equal(0, res.DeoptCount);
        Assert.Equal(166.0, res.TotalCostNs, 1e-9);
    }

    [Test("deoptimizes back to interpreter when runtime value types change")]
    public static void DeoptimizesOnTypeChange()
    {
        var events = new[]
        {
            new CallEvent("Order", true),
            new CallEvent("Order", true),
            new CallEvent("Order", true),
            new CallEvent("Order", true),
            new CallEvent("Order", false),
            new CallEvent("Order", false),
        };
        var res = JitProfiler.SimulateJitAndIc(BaseConfig, events);

        Assert.Equal(1, res.DeoptCount);
        Assert.Equal("interpreter", res.FinalTier);
        Assert.Equal(6, res.TotalCalls);
        Assert.Equal(360.0, res.TotalCostNs, 1e-9);
    }

    // beginner mistake: keeping polymorphic state instead of degrading to megamorphic once unique shapes exceed the limit
    [Test("degrades call sites from polymorphic to megamorphic past the shape limit")]
    public static void DegradesToMegamorphic()
    {
        var events = new[]
        {
            new CallEvent("S1", true),
            new CallEvent("S2", true),
            new CallEvent("S2", true),
            new CallEvent("S3", true),
            new CallEvent("S4", true),
            new CallEvent("S1", true),
        };
        var res = JitProfiler.SimulateJitAndIc(BaseConfig, events);

        Assert.Equal("megamorphic", res.IcState);
        Assert.Equal(4, res.UniqueShapeCount);
        Assert.Equal(267.0, res.TotalCostNs, 1e-9);
    }

    [Test("rejects invalid tier thresholds, negative latencies, and empty shape names")]
    public static void RejectsInvalidInputs()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            JitProfiler.SimulateJitAndIc(BaseConfig with { BaselineThreshold = 0 }, Array.Empty<CallEvent>())
        );
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            JitProfiler.SimulateJitAndIc(BaseConfig with { OptimizeThreshold = 2 }, Array.Empty<CallEvent>())
        );
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            JitProfiler.SimulateJitAndIc(BaseConfig with { IcHitPenaltyNs = -1.0 }, Array.Empty<CallEvent>())
        );
        Assert.Throws<ArgumentException>(() =>
            JitProfiler.SimulateJitAndIc(BaseConfig, new[] { new CallEvent("   ", true) })
        );
    }
}
