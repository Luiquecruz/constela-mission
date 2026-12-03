using System;
using System.Collections.Generic;

public sealed record TrafficNode(string Id, string Tag, int SizeBytes, IReadOnlyList<string> Refs);

public sealed record TrafficSnapshot(int Tick, IReadOnlyList<string> Roots, IReadOnlyList<TrafficNode> Nodes);

public sealed record LeakDetectorConfig(
    int MinGrowthTicks,
    long MinNetGrowthBytes,
    double MinRetainedSlopeBytesPerTick
);

public sealed record SuspectTagReport(
    string Tag,
    long InitialBytes,
    long FinalBytes,
    long NetGrowthBytes,
    int GrowthTicks,
    double SlopeBytesPerTick
);

public sealed record RetainerReport(
    string Id,
    string Tag,
    int FinalShallowBytes,
    long FinalRetainedBytes,
    long RetainedGrowthBytes
);

public sealed record LeakDetectionReport(
    bool LeakDetected,
    long NetHeapGrowthBytes,
    double HeapSlopeBytesPerTick,
    int ConsecutiveGrowthTicks,
    IReadOnlyList<SuspectTagReport> SuspectTags,
    IReadOnlyList<RetainerReport> TopRetainers
);

public static class LeakDetector
{
    private sealed record AnalyzedSnapshot(
        int Tick,
        long TotalReachableBytes,
        Dictionary<string, long> TagBytes,
        Dictionary<string, long> RetainedBytes,
        Dictionary<string, (string Tag, int ShallowBytes)> NodeInfo
    );

    private static int Intersect(int[] idoms, int b1, int b2)
    {
        int f1 = b1;
        int f2 = b2;
        while (f1 != f2)
        {
            while (f1 > f2) f1 = idoms[f1];
            while (f2 > f1) f2 = idoms[f2];
        }
        return f1;
    }

    private static AnalyzedSnapshot AnalyzeSnapshot(TrafficSnapshot snapshot)
    {
        if (snapshot is null)
        {
            throw new ArgumentNullException(nameof(snapshot));
        }
        if (snapshot.Tick < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(snapshot), "Tick must be >= 0");
        }
        if (snapshot.Roots is null || snapshot.Nodes is null)
        {
            throw new ArgumentNullException(nameof(snapshot), "Roots and Nodes cannot be null");
        }

        var nodeMap = new Dictionary<string, TrafficNode>(StringComparer.Ordinal);
        for (int i = 0; i < snapshot.Nodes.Count; i++)
        {
            var node = snapshot.Nodes[i] ?? throw new ArgumentException("Node cannot be null");
            if (string.IsNullOrWhiteSpace(node.Id) || string.IsNullOrWhiteSpace(node.Tag))
            {
                throw new ArgumentException("Node Id and Tag must be non-empty");
            }
            if (nodeMap.ContainsKey(node.Id))
            {
                throw new ArgumentException($"Duplicate node id: {node.Id}");
            }
            if (node.SizeBytes < 0 || node.SizeBytes > 100_000_000)
            {
                throw new ArgumentOutOfRangeException(nameof(snapshot), "SizeBytes must be 0..100,000,000");
            }
            if (node.Refs is null)
            {
                throw new ArgumentException($"Refs cannot be null on {node.Id}");
            }
            nodeMap[node.Id] = node;
        }

        for (int i = 0; i < snapshot.Nodes.Count; i++)
        {
            var node = snapshot.Nodes[i];
            for (int j = 0; j < node.Refs.Count; j++)
            {
                string r = node.Refs[j];
                if (r is null || !nodeMap.ContainsKey(r))
                {
                    throw new ArgumentException($"Dangling ref {r} from {node.Id}");
                }
            }
        }

        var uniqueRoots = new List<string>();
        var rootSet = new HashSet<string>(StringComparer.Ordinal);
        for (int i = 0; i < snapshot.Roots.Count; i++)
        {
            string r = snapshot.Roots[i];
            if (r is null || !nodeMap.ContainsKey(r))
            {
                throw new ArgumentException($"Unknown root id: {r}");
            }
            if (rootSet.Add(r))
            {
                uniqueRoots.Add(r);
            }
        }

        var dfsVisited = new HashSet<string>(StringComparer.Ordinal);
        var dfsPost = new List<string>();
        var stack = new Stack<(string Id, bool Expanded)>();

        for (int rIdx = uniqueRoots.Count - 1; rIdx >= 0; rIdx--)
        {
            string rootId = uniqueRoots[rIdx];
            if (!dfsVisited.Add(rootId))
            {
                continue;
            }
            stack.Push((rootId, false));
            while (stack.Count > 0)
            {
                var top = stack.Pop();
                if (!top.Expanded)
                {
                    stack.Push((top.Id, true));
                    var refs = nodeMap[top.Id].Refs;
                    for (int i = refs.Count - 1; i >= 0; i--)
                    {
                        string nxt = refs[i];
                        if (dfsVisited.Add(nxt))
                        {
                            stack.Push((nxt, false));
                        }
                    }
                }
                else
                {
                    dfsPost.Add(top.Id);
                }
            }
        }

        int n = dfsPost.Count;
        var tagBytes = new Dictionary<string, long>(StringComparer.Ordinal);
        var retainedBytes = new Dictionary<string, long>(StringComparer.Ordinal);
        var nodeInfo = new Dictionary<string, (string Tag, int ShallowBytes)>(StringComparer.Ordinal);

        if (n == 0)
        {
            return new AnalyzedSnapshot(snapshot.Tick, 0L, tagBytes, retainedBytes, nodeInfo);
        }

        var reachableOrder = new string[n];
        var idxOf = new Dictionary<string, int>(n, StringComparer.Ordinal);
        for (int i = 0; i < n; i++)
        {
            string id = dfsPost[n - 1 - i];
            reachableOrder[i] = id;
            idxOf[id] = i + 1;
        }

        var preds = new List<int>[n + 1];
        for (int i = 0; i <= n; i++)
        {
            preds[i] = new List<int>();
        }
        for (int i = 0; i < uniqueRoots.Count; i++)
        {
            preds[idxOf[uniqueRoots[i]]].Add(0);
        }
        for (int i = 0; i < n; i++)
        {
            int u = i + 1;
            var refs = nodeMap[reachableOrder[i]].Refs;
            var seenEdge = new HashSet<int>();
            for (int j = 0; j < refs.Count; j++)
            {
                int v = idxOf[refs[j]];
                if (seenEdge.Add(v))
                {
                    preds[v].Add(u);
                }
            }
        }

        var idoms = new int[n + 1];
        for (int i = 1; i <= n; i++)
        {
            idoms[i] = -1;
        }
        idoms[0] = 0;

        bool changed = true;
        while (changed)
        {
            changed = false;
            for (int u = 1; u <= n; u++)
            {
                var pList = preds[u];
                int newIdom = -1;
                for (int k = 0; k < pList.Count; k++)
                {
                    if (idoms[pList[k]] != -1)
                    {
                        newIdom = pList[k];
                        break;
                    }
                }
                for (int k = 0; k < pList.Count; k++)
                {
                    int p = pList[k];
                    if (p != newIdom && idoms[p] != -1)
                    {
                        newIdom = Intersect(idoms, p, newIdom);
                    }
                }
                if (idoms[u] != newIdom)
                {
                    idoms[u] = newIdom;
                    changed = true;
                }
            }
        }

        var retained = new long[n + 1];
        long totalReachable = 0L;
        for (int u = 1; u <= n; u++)
        {
            string id = reachableOrder[u - 1];
            var node = nodeMap[id];
            retained[u] = node.SizeBytes;
            totalReachable += node.SizeBytes;
            tagBytes[node.Tag] = tagBytes.TryGetValue(node.Tag, out long prevB)
                ? prevB + node.SizeBytes
                : node.SizeBytes;
            nodeInfo[id] = (node.Tag, node.SizeBytes);
        }
        for (int u = n; u >= 1; u--)
        {
            retained[idoms[u]] += retained[u];
        }
        for (int u = 1; u <= n; u++)
        {
            retainedBytes[reachableOrder[u - 1]] = retained[u];
        }

        return new AnalyzedSnapshot(snapshot.Tick, totalReachable, tagBytes, retainedBytes, nodeInfo);
    }

    public static LeakDetectionReport AnalyzeMemoryTraffic(
        IReadOnlyList<TrafficSnapshot> snapshots,
        LeakDetectorConfig config
    )
    {
        if (snapshots is null || snapshots.Count < 2)
        {
            throw new ArgumentException("snapshots must contain at least 2 entries", nameof(snapshots));
        }
        if (config is null)
        {
            throw new ArgumentNullException(nameof(config));
        }
        if (config.MinGrowthTicks < 1)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "MinGrowthTicks must be >= 1");
        }
        if (config.MinNetGrowthBytes < 1)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "MinNetGrowthBytes must be >= 1");
        }
        if (!double.IsFinite(config.MinRetainedSlopeBytesPerTick) || config.MinRetainedSlopeBytesPerTick <= 0.0)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "MinRetainedSlopeBytesPerTick must be finite > 0");
        }

        var analyzed = new List<AnalyzedSnapshot>(snapshots.Count);
        for (int i = 0; i < snapshots.Count; i++)
        {
            var parsed = AnalyzeSnapshot(snapshots[i]);
            if (i > 0 && parsed.Tick <= analyzed[i - 1].Tick)
            {
                throw new ArgumentException("snapshot ticks must strictly increase");
            }
            analyzed.Add(parsed);
        }

        var first = analyzed[0];
        var last = analyzed[analyzed.Count - 1];
        double tickSpan = last.Tick - first.Tick;
        long netHeapGrowth = last.TotalReachableBytes - first.TotalReachableBytes;
        double heapSlope = netHeapGrowth / tickSpan;

        int consec = 0;
        int streak = 0;
        for (int i = 1; i < analyzed.Count; i++)
        {
            if (analyzed[i].TotalReachableBytes > analyzed[i - 1].TotalReachableBytes)
            {
                streak++;
                if (streak > consec)
                {
                    consec = streak;
                }
            }
            else
            {
                streak = 0;
            }
        }

        var allTags = new HashSet<string>(StringComparer.Ordinal);
        for (int i = 0; i < analyzed.Count; i++)
        {
            foreach (string tag in analyzed[i].TagBytes.Keys)
            {
                allTags.Add(tag);
            }
        }

        var suspectTags = new List<SuspectTagReport>();
        foreach (string tag in allTags)
        {
            long initB = first.TagBytes.TryGetValue(tag, out long fb) ? fb : 0L;
            long finalB = last.TagBytes.TryGetValue(tag, out long lb) ? lb : 0L;
            long netB = finalB - initB;
            double slope = netB / tickSpan;

            int growthTicks = 0;
            for (int i = 1; i < analyzed.Count; i++)
            {
                long prev = analyzed[i - 1].TagBytes.TryGetValue(tag, out long pv) ? pv : 0L;
                long curr = analyzed[i].TagBytes.TryGetValue(tag, out long cv) ? cv : 0L;
                if (curr > prev)
                {
                    growthTicks++;
                }
            }

            if (
                netB >= config.MinNetGrowthBytes &&
                growthTicks >= config.MinGrowthTicks &&
                slope >= config.MinRetainedSlopeBytesPerTick
            )
            {
                suspectTags.Add(new SuspectTagReport(tag, initB, finalB, netB, growthTicks, slope));
            }
        }

        suspectTags.Sort((a, b) =>
        {
            int cmp = b.SlopeBytesPerTick.CompareTo(a.SlopeBytesPerTick);
            return cmp != 0 ? cmp : StringComparer.Ordinal.Compare(a.Tag, b.Tag);
        });

        var topRetainers = new List<RetainerReport>();
        foreach (var pair in last.RetainedBytes)
        {
            long initRet = first.RetainedBytes.TryGetValue(pair.Key, out long ir) ? ir : 0L;
            long retGrowth = pair.Value - initRet;
            if (retGrowth > 0L)
            {
                var info = last.NodeInfo[pair.Key];
                topRetainers.Add(new RetainerReport(pair.Key, info.Tag, info.ShallowBytes, pair.Value, retGrowth));
            }
        }

        topRetainers.Sort((a, b) =>
        {
            int cmp = b.RetainedGrowthBytes.CompareTo(a.RetainedGrowthBytes);
            return cmp != 0 ? cmp : StringComparer.Ordinal.Compare(a.Id, b.Id);
        });

        return new LeakDetectionReport(
            suspectTags.Count > 0,
            netHeapGrowth,
            heapSlope,
            consec,
            suspectTags.ToArray(),
            topRetainers.ToArray()
        );
    }
}
