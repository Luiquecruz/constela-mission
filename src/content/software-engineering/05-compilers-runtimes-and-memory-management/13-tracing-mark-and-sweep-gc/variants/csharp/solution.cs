using System;
using System.Collections.Generic;

public sealed record CollectResult(
    int MarkedCount,
    int SweptCount,
    int ReclaimedBytes,
    int LiveBytes,
    IReadOnlyList<string> ReclaimedIds
);

public sealed class MarkSweepCollector
{
    private sealed class HeapObject
    {
        public int SizeBytes;
        public readonly HashSet<string> Outgoing = new(StringComparer.Ordinal);
    }

    private readonly Dictionary<string, HeapObject> _heap = new(StringComparer.Ordinal);
    private readonly HashSet<string> _roots = new(StringComparer.Ordinal);

    private HeapObject RequireObj(string id)
    {
        if (id is null || !_heap.TryGetValue(id, out var obj))
        {
            throw new ArgumentException($"Unknown or collected object id: {id}", nameof(id));
        }
        return obj;
    }

    public void Allocate(string id, int sizeBytes)
    {
        if (string.IsNullOrWhiteSpace(id))
        {
            throw new ArgumentException("id must be non-empty", nameof(id));
        }
        if (_heap.ContainsKey(id))
        {
            throw new ArgumentException($"Duplicate object id: {id}", nameof(id));
        }
        if (sizeBytes < 1 || sizeBytes > 100_000_000)
        {
            throw new ArgumentOutOfRangeException(nameof(sizeBytes), "sizeBytes must be 1..100,000,000");
        }
        _heap[id] = new HeapObject { SizeBytes = sizeBytes };
    }

    public void AddRoot(string id)
    {
        _ = RequireObj(id);
        _roots.Add(id);
    }

    public void RemoveRoot(string id)
    {
        _ = RequireObj(id);
        _roots.Remove(id);
    }

    public void AddReference(string fromId, string toId)
    {
        var from = RequireObj(fromId);
        _ = RequireObj(toId);
        from.Outgoing.Add(toId);
    }

    public void RemoveReference(string fromId, string toId)
    {
        var from = RequireObj(fromId);
        _ = RequireObj(toId);
        from.Outgoing.Remove(toId);
    }

    public CollectResult Collect()
    {
        var marked = new HashSet<string>(StringComparer.Ordinal);
        var queue = new Queue<string>();

        foreach (string rootId in _roots)
        {
            if (_heap.ContainsKey(rootId) && marked.Add(rootId))
            {
                queue.Enqueue(rootId);
            }
        }

        while (queue.Count > 0)
        {
            string currId = queue.Dequeue();
            if (!_heap.TryGetValue(currId, out var curr))
            {
                continue;
            }
            foreach (string nxtId in curr.Outgoing)
            {
                if (_heap.ContainsKey(nxtId) && marked.Add(nxtId))
                {
                    queue.Enqueue(nxtId);
                }
            }
        }

        var reclaimed = new List<string>();
        int reclaimedBytes = 0;
        foreach (var pair in _heap)
        {
            if (!marked.Contains(pair.Key))
            {
                reclaimed.Add(pair.Key);
                reclaimedBytes += pair.Value.SizeBytes;
            }
        }

        for (int i = 0; i < reclaimed.Count; i++)
        {
            string deadId = reclaimed[i];
            _heap.Remove(deadId);
            _roots.Remove(deadId);
        }

        int liveBytes = 0;
        foreach (var obj in _heap.Values)
        {
            liveBytes += obj.SizeBytes;
            for (int i = 0; i < reclaimed.Count; i++)
            {
                obj.Outgoing.Remove(reclaimed[i]);
            }
        }

        reclaimed.Sort(StringComparer.Ordinal);
        return new CollectResult(marked.Count, reclaimed.Count, reclaimedBytes, liveBytes, reclaimed.ToArray());
    }

    public IReadOnlyList<string> LiveIds()
    {
        var ids = new List<string>(_heap.Keys);
        ids.Sort(StringComparer.Ordinal);
        return ids.ToArray();
    }
}
