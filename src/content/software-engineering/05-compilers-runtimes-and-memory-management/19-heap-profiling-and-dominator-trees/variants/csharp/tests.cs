using System;
using System.Collections.Generic;
using Dojo;

public static class HeapProfilerTests
{
    [Test("computes shallow and retained sizes across chains and subtrees")]
    public static void ComputesShallowAndRetainedSizes()
    {
        var analysis = HeapProfiler.AnalyzeHeapSnapshot(new HeapSnapshot(
            new[] { "app" },
            new[]
            {
                new SnapshotNodeInput("app", 40, new[] { "cache", "config" }),
                new SnapshotNodeInput("cache", 100, new[] { "entryA", "entryB" }),
                new SnapshotNodeInput("entryA", 500, Array.Empty<string>()),
                new SnapshotNodeInput("entryB", 300, Array.Empty<string>()),
                new SnapshotNodeInput("config", 60, Array.Empty<string>()),
            }
        ));

        Assert.Equal(5, analysis.ReachableCount);
        Assert.Equal(1000L, analysis.TotalReachableBytes);
        Assert.SequenceEqual(
            new[]
            {
                new DominatorNodeReport("app", 40, 1000, null),
                new DominatorNodeReport("cache", 100, 900, "app"),
                new DominatorNodeReport("entryA", 500, 500, "cache"),
                new DominatorNodeReport("entryB", 300, 300, "cache"),
                new DominatorNodeReport("config", 60, 60, "app"),
            },
            analysis.Nodes
        );
    }

    // beginner mistake: counting all reachable descendants instead of only strictly dominated nodes in retained size
    [Test("excludes diamond shared objects from a single branch retained size")]
    public static void ExcludesDiamondSharedFromBranch()
    {
        var analysis = HeapProfiler.AnalyzeHeapSnapshot(new HeapSnapshot(
            new[] { "router" },
            new[]
            {
                new SnapshotNodeInput("router", 20, new[] { "svcA", "svcB" }),
                new SnapshotNodeInput("svcA", 30, new[] { "sharedPool" }),
                new SnapshotNodeInput("svcB", 50, new[] { "sharedPool" }),
                new SnapshotNodeInput("sharedPool", 1000, Array.Empty<string>()),
            }
        ));

        var byId = new Dictionary<string, DominatorNodeReport>(StringComparer.Ordinal);
        for (int i = 0; i < analysis.Nodes.Count; i++)
        {
            byId[analysis.Nodes[i].Id] = analysis.Nodes[i];
        }

        Assert.Equal(new DominatorNodeReport("svcA", 30, 30L, "router"), byId["svcA"]);
        Assert.Equal(new DominatorNodeReport("svcB", 50, 50L, "router"), byId["svcB"]);
        Assert.Equal(new DominatorNodeReport("sharedPool", 1000, 1000L, "router"), byId["sharedPool"]);
        Assert.Equal(1100L, byId["router"].RetainedBytes);
    }

    [Test("ignores unreachable nodes and handles cycles during dominator analysis")]
    public static void IgnoresUnreachableAndHandlesCycles()
    {
        var analysis = HeapProfiler.AnalyzeHeapSnapshot(new HeapSnapshot(
            new[] { "r" },
            new[]
            {
                new SnapshotNodeInput("r", 10, new[] { "a" }),
                new SnapshotNodeInput("a", 20, new[] { "b" }),
                new SnapshotNodeInput("b", 30, new[] { "a" }),
                new SnapshotNodeInput("dead1", 9000, new[] { "dead2" }),
                new SnapshotNodeInput("dead2", 9000, new[] { "dead1" }),
            }
        ));

        Assert.Equal(3, analysis.ReachableCount);
        Assert.Equal(60L, analysis.TotalReachableBytes);
        Assert.SequenceEqual(
            new[]
            {
                new DominatorNodeReport("r", 10, 60L, null),
                new DominatorNodeReport("a", 20, 50L, "r"),
                new DominatorNodeReport("b", 30, 30L, "a"),
            },
            analysis.Nodes
        );
    }

    [Test("rejects duplicate node ids, negative sizes, and dangling references")]
    public static void RejectsInvalidSnapshots()
    {
        Assert.Throws<ArgumentException>(() =>
            HeapProfiler.AnalyzeHeapSnapshot(new HeapSnapshot(
                new[] { "a" },
                new[]
                {
                    new SnapshotNodeInput("a", 10, Array.Empty<string>()),
                    new SnapshotNodeInput("a", 20, Array.Empty<string>()),
                }
            ))
        );
        Assert.Throws<ArgumentOutOfRangeException>(() =>
            HeapProfiler.AnalyzeHeapSnapshot(new HeapSnapshot(
                new[] { "a" },
                new[] { new SnapshotNodeInput("a", -5, Array.Empty<string>()) }
            ))
        );
        Assert.Throws<ArgumentException>(() =>
            HeapProfiler.AnalyzeHeapSnapshot(new HeapSnapshot(
                new[] { "a" },
                new[] { new SnapshotNodeInput("a", 10, new[] { "ghost" }) }
            ))
        );
        Assert.Throws<ArgumentException>(() =>
            HeapProfiler.AnalyzeHeapSnapshot(new HeapSnapshot(
                new[] { "missingRoot" },
                new[] { new SnapshotNodeInput("a", 10, Array.Empty<string>()) }
            ))
        );
    }
}
