using System;
using System.Collections.Generic;

public sealed record RefCountStats(
    int LiveCount,
    int ReclaimedCount,
    int LiveBytes,
    IReadOnlyList<string> LeakedCycleIds,
    int LeakedBytes
);

public sealed class RefCountHeap
{
    private sealed class HeapNode
    {
        public int SizeBytes;
        public int RootRefs;
        public int RefCount;
        public readonly HashSet<string> Outgoing = new(StringComparer.Ordinal);
    }

    private readonly Dictionary<string, HeapNode> _live = new(StringComparer.Ordinal);
    private int _reclaimedTotal;

    private HeapNode GetNode(string id)
    {
        if (id is null || !_live.TryGetValue(id, out var node))
        {
            throw new ArgumentException($"Unknown or reclaimed object id: {id}", nameof(id));
        }
        return node;
    }

    private int DecrementAndCascade(string startId)
    {
        int freedNow = 0;
        var queue = new Queue<string>();
        queue.Enqueue(startId);

        while (queue.Count > 0)
        {
            string targetId = queue.Dequeue();
            if (!_live.TryGetValue(targetId, out var node))
            {
                continue;
            }
            node.RefCount--;
            if (node.RefCount == 0)
            {
                var children = new List<string>(node.Outgoing);
                node.Outgoing.Clear();
                _live.Remove(targetId);
                _reclaimedTotal++;
                freedNow++;
                for (int i = 0; i < children.Count; i++)
                {
                    if (_live.ContainsKey(children[i]))
                    {
                        queue.Enqueue(children[i]);
                    }
                }
            }
        }

        return freedNow;
    }

    public void Allocate(string id, int sizeBytes)
    {
        if (string.IsNullOrWhiteSpace(id))
        {
            throw new ArgumentException("id must be non-empty", nameof(id));
        }
        if (_live.ContainsKey(id))
        {
            throw new ArgumentException($"Duplicate object id: {id}", nameof(id));
        }
        if (sizeBytes < 1 || sizeBytes > 100_000_000)
        {
            throw new ArgumentOutOfRangeException(nameof(sizeBytes), "sizeBytes must be 1..100,000,000");
        }

        _live[id] = new HeapNode
        {
            SizeBytes = sizeBytes,
            RootRefs = 1,
            RefCount = 1,
        };
    }

    public void AddEdge(string fromId, string toId)
    {
        var from = GetNode(fromId);
        var to = GetNode(toId);
        if (from.Outgoing.Add(toId))
        {
            to.RefCount++;
        }
    }

    public int RemoveEdge(string fromId, string toId)
    {
        var from = GetNode(fromId);
        _ = GetNode(toId);
        if (!from.Outgoing.Remove(toId))
        {
            throw new InvalidOperationException($"Edge {fromId} -> {toId} does not exist");
        }
        return DecrementAndCascade(toId);
    }

    public int ReleaseRoot(string id)
    {
        var node = GetNode(id);
        if (node.RootRefs <= 0)
        {
            throw new InvalidOperationException($"Object {id} already has zero root references");
        }
        node.RootRefs--;
        return DecrementAndCascade(id);
    }

    public IReadOnlyList<string> DetectLeakedCycles()
    {
        var visited = new HashSet<string>(StringComparer.Ordinal);
        var queue = new Queue<string>();

        foreach (var pair in _live)
        {
            if (pair.Value.RootRefs > 0)
            {
                visited.Add(pair.Key);
                queue.Enqueue(pair.Key);
            }
        }

        while (queue.Count > 0)
        {
            string currId = queue.Dequeue();
            if (!_live.TryGetValue(currId, out var curr))
            {
                continue;
            }
            foreach (string nxtId in curr.Outgoing)
            {
                if (_live.ContainsKey(nxtId) && visited.Add(nxtId))
                {
                    queue.Enqueue(nxtId);
                }
            }
        }

        var leaked = new List<string>();
        foreach (string id in _live.Keys)
        {
            if (!visited.Contains(id))
            {
                leaked.Add(id);
            }
        }
        leaked.Sort(StringComparer.Ordinal);
        return leaked.ToArray();
    }

    public RefCountStats Stats()
    {
        int liveBytes = 0;
        foreach (var node in _live.Values)
        {
            liveBytes += node.SizeBytes;
        }
        var leakedIds = DetectLeakedCycles();
        int leakedBytes = 0;
        for (int i = 0; i < leakedIds.Count; i++)
        {
            leakedBytes += _live[leakedIds[i]].SizeBytes;
        }
        return new RefCountStats(_live.Count, _reclaimedTotal, liveBytes, leakedIds, leakedBytes);
    }
}
