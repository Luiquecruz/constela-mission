using System;
using Dojo;

public static class LeakDetectorTests
{
    private static readonly LeakDetectorConfig DefaultConfig = new(2, 200, 10.0);

    [Test("detects steadily growing retained objects and identifies the leaking tag and retainer")]
    public static void DetectsGrowingLeakAndRetainer()
    {
        var report = LeakDetector.AnalyzeMemoryTraffic(
            new[]
            {
                new TrafficSnapshot(
                    0,
                    new[] { "bus" },
                    new[]
                    {
                        new TrafficNode("bus", "EventBus", 50, new[] { "l1" }),
                        new TrafficNode("l1", "Listener", 100, Array.Empty<string>()),
                    }
                ),
                new TrafficSnapshot(
                    10,
                    new[] { "bus" },
                    new[]
                    {
                        new TrafficNode("bus", "EventBus", 50, new[] { "l1", "l2" }),
                        new TrafficNode("l1", "Listener", 100, Array.Empty<string>()),
                        new TrafficNode("l2", "Listener", 200, Array.Empty<string>()),
                    }
                ),
                new TrafficSnapshot(
                    20,
                    new[] { "bus" },
                    new[]
                    {
                        new TrafficNode("bus", "EventBus", 50, new[] { "l1", "l2", "l3" }),
                        new TrafficNode("l1", "Listener", 100, Array.Empty<string>()),
                        new TrafficNode("l2", "Listener", 200, Array.Empty<string>()),
                        new TrafficNode("l3", "Listener", 300, Array.Empty<string>()),
                    }
                ),
            },
            DefaultConfig
        );

        Assert.Equal(true, report.LeakDetected);
        Assert.Equal(500L, report.NetHeapGrowthBytes);
        Assert.Equal(25.0, report.HeapSlopeBytesPerTick, 1e-9);
        Assert.Equal(2, report.ConsecutiveGrowthTicks);
        Assert.SequenceEqual(
            new[] { new SuspectTagReport("Listener", 100L, 600L, 500L, 2, 25.0) },
            report.SuspectTags
        );
        Assert.Equal(
            new RetainerReport("bus", "EventBus", 50, 650L, 500L),
            report.TopRetainers[0]
        );
    }

    // beginner mistake: flagging large static caches by absolute size instead of sustained growth across snapshots
    [Test("ignores large steady state caches that do not grow across snapshots")]
    public static void IgnoresLargeSteadyStateCaches()
    {
        var report = LeakDetector.AnalyzeMemoryTraffic(
            new[]
            {
                new TrafficSnapshot(0, new[] { "cache" }, new[] { new TrafficNode("cache", "RoutingCache", 50000, Array.Empty<string>()) }),
                new TrafficSnapshot(10, new[] { "cache" }, new[] { new TrafficNode("cache", "RoutingCache", 50000, Array.Empty<string>()) }),
                new TrafficSnapshot(20, new[] { "cache" }, new[] { new TrafficNode("cache", "RoutingCache", 50000, Array.Empty<string>()) }),
            },
            DefaultConfig
        );

        Assert.Equal(false, report.LeakDetected);
        Assert.Equal(0L, report.NetHeapGrowthBytes);
        Assert.Equal(0.0, report.HeapSlopeBytesPerTick, 1e-9);
        Assert.Equal(0, report.ConsecutiveGrowthTicks);
        Assert.SequenceEqual(Array.Empty<SuspectTagReport>(), report.SuspectTags);
        Assert.SequenceEqual(Array.Empty<RetainerReport>(), report.TopRetainers);
    }

    [Test("filters out unreachable garbage before computing leak slopes")]
    public static void FiltersUnreachableGarbageBeforeSlopes()
    {
        var report = LeakDetector.AnalyzeMemoryTraffic(
            new[]
            {
                new TrafficSnapshot(0, new[] { "root" }, new[] { new TrafficNode("root", "App", 100, Array.Empty<string>()) }),
                new TrafficSnapshot(
                    5,
                    new[] { "root" },
                    new[]
                    {
                        new TrafficNode("root", "App", 100, Array.Empty<string>()),
                        new TrafficNode("dead1", "TempDto", 5000, Array.Empty<string>()),
                    }
                ),
                new TrafficSnapshot(
                    10,
                    new[] { "root" },
                    new[]
                    {
                        new TrafficNode("root", "App", 100, Array.Empty<string>()),
                        new TrafficNode("dead1", "TempDto", 5000, new[] { "dead2" }),
                        new TrafficNode("dead2", "TempDto", 5000, new[] { "dead1" }),
                    }
                ),
            },
            DefaultConfig
        );

        Assert.Equal(false, report.LeakDetected);
        Assert.Equal(0L, report.NetHeapGrowthBytes);
        Assert.SequenceEqual(Array.Empty<SuspectTagReport>(), report.SuspectTags);
        Assert.SequenceEqual(Array.Empty<RetainerReport>(), report.TopRetainers);
    }

    [Test("rejects fewer than two snapshots, non monotonic ticks, and invalid thresholds")]
    public static void RejectsInvalidTrafficInputs()
    {
        Assert.Throws<ArgumentException>(() =>
            LeakDetector.AnalyzeMemoryTraffic(
                new[] { new TrafficSnapshot(0, Array.Empty<string>(), Array.Empty<TrafficNode>()) },
                DefaultConfig
            )
        );
        Assert.Throws<ArgumentException>(() =>
            LeakDetector.AnalyzeMemoryTraffic(
                new[]
                {
                    new TrafficSnapshot(10, Array.Empty<string>(), Array.Empty<TrafficNode>()),
                    new TrafficSnapshot(10, Array.Empty<string>(), Array.Empty<TrafficNode>()),
                },
                DefaultConfig
            )
        );
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            LeakDetector.AnalyzeMemoryTraffic(
                new[]
                {
                    new TrafficSnapshot(0, Array.Empty<string>(), Array.Empty<TrafficNode>()),
                    new TrafficSnapshot(10, Array.Empty<string>(), Array.Empty<TrafficNode>()),
                },
                DefaultConfig with { MinGrowthTicks = 0 }
            )
        );
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            LeakDetector.AnalyzeMemoryTraffic(
                new[]
                {
                    new TrafficSnapshot(0, Array.Empty<string>(), Array.Empty<TrafficNode>()),
                    new TrafficSnapshot(10, Array.Empty<string>(), Array.Empty<TrafficNode>()),
                },
                DefaultConfig with { MinRetainedSlopeBytesPerTick = 0.0 }
            )
        );
    }
}
