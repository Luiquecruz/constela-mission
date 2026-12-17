using System;
using System.Collections.Generic;

public sealed record SnapshotNodeInput(string Id, int SizeBytes, IReadOnlyList<string> Refs);

public sealed record HeapSnapshot(IReadOnlyList<string> Roots, IReadOnlyList<SnapshotNodeInput> Nodes);

public sealed record DominatorNodeReport(
    string Id,
    int ShallowBytes,
    long RetainedBytes,
    string? ImmediateDominator
);

public sealed record HeapAnalysisResult(
    int ReachableCount,
    long TotalReachableBytes,
    IReadOnlyList<DominatorNodeReport> Nodes
);

public static class HeapProfiler
{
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

    public static HeapAnalysisResult AnalyzeHeapSnapshot(HeapSnapshot snapshot)
    {
        if (snapshot is null)
        {
            throw new ArgumentNullException(nameof(snapshot));
        }
        if (snapshot.Roots is null || snapshot.Nodes is null)
        {
            throw new ArgumentNullException(nameof(snapshot), "Roots and Nodes must not be null");
        }

        var nodeMap = new Dictionary<string, SnapshotNodeInput>(StringComparer.Ordinal);
        for (int i = 0; i < snapshot.Nodes.Count; i++)
        {
            var node = snapshot.Nodes[i] ?? throw new ArgumentException("Node cannot be null");
            if (string.IsNullOrWhiteSpace(node.Id))
            {
                throw new ArgumentException("Node Id must be non-empty");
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
                    throw new ArgumentException($"Dangling reference {r} from {node.Id}");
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
        var dfsPostOrder = new List<string>();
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
                    dfsPostOrder.Add(top.Id);
                }
            }
        }

        int n = dfsPostOrder.Count;
        if (n == 0)
        {
            return new HeapAnalysisResult(0, 0L, Array.Empty<DominatorNodeReport>());
        }

        var reachableOrder = new string[n];
        var idxOf = new Dictionary<string, int>(n, StringComparer.Ordinal);
        for (int i = 0; i < n; i++)
        {
            string id = dfsPostOrder[n - 1 - i];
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
        long totalReachableBytes = 0L;
        for (int u = 1; u <= n; u++)
        {
            long sz = nodeMap[reachableOrder[u - 1]].SizeBytes;
            retained[u] = sz;
            totalReachableBytes += sz;
        }
        for (int u = n; u >= 1; u--)
        {
            retained[idoms[u]] += retained[u];
        }

        var reports = new List<DominatorNodeReport>(n);
        for (int u = 1; u <= n; u++)
        {
            string id = reachableOrder[u - 1];
            int idomIdx = idoms[u];
            reports.Add(new DominatorNodeReport(
                id,
                nodeMap[id].SizeBytes,
                retained[u],
                idomIdx == 0 ? null : reachableOrder[idomIdx - 1]
            ));
        }

        reports.Sort((a, b) =>
        {
            int cmp = b.RetainedBytes.CompareTo(a.RetainedBytes);
            return cmp != 0 ? cmp : StringComparer.Ordinal.Compare(a.Id, b.Id);
        });

        return new HeapAnalysisResult(n, totalReachableBytes, reports.ToArray());
    }
}
