using System;
using System.Collections.Generic;

public sealed record GenerationalGcConfig(int EdenCapacityBytes, int PromotionAge);

public sealed record MinorCollectResult(
    int ReclaimedCount,
    int ReclaimedBytes,
    int PromotedCount,
    IReadOnlyList<string> PromotedIds,
    int RememberedRootsScanned
);

public sealed record MajorCollectResult(
    int ReclaimedCount,
    int ReclaimedBytes,
    int LiveCount,
    int LiveBytes
);

public sealed record GenerationalStats(
    int Gen0Count,
    int Gen1Count,
    int Gen2Count,
    int RememberedSetSize,
    int MinorCollections,
    int MajorCollections,
    int TotalPromotions
);

public sealed class GenerationalGc
{
    private sealed class GenNode
    {
        public int SizeBytes;
        public int Gen;
        public int Age;
        public readonly HashSet<string> Outgoing = new(StringComparer.Ordinal);
    }

    private readonly int _edenCapacityBytes;
    private readonly int _promotionAge;
    private readonly Dictionary<string, GenNode> _heap = new(StringComparer.Ordinal);
    private readonly HashSet<string> _roots = new(StringComparer.Ordinal);
    private readonly Dictionary<string, HashSet<string>> _remembered = new(StringComparer.Ordinal);

    private int _minorCollections;
    private int _majorCollections;
    private int _totalPromotions;

    public GenerationalGc(GenerationalGcConfig config)
    {
        if (config is null)
        {
            throw new ArgumentNullException(nameof(config));
        }
        if (config.EdenCapacityBytes < 1 || config.EdenCapacityBytes > 100_000_000)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "EdenCapacityBytes must be 1..100,000,000");
        }
        if (config.PromotionAge < 1 || config.PromotionAge > 10)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "PromotionAge must be 1..10");
        }
        _edenCapacityBytes = config.EdenCapacityBytes;
        _promotionAge = config.PromotionAge;
    }

    private GenNode RequireNode(string id)
    {
        if (id is null || !_heap.TryGetValue(id, out var node))
        {
            throw new ArgumentException($"Unknown or collected object id: {id}", nameof(id));
        }
        return node;
    }

    private void RebuildRemembered()
    {
        _remembered.Clear();
        foreach (var pair in _heap)
        {
            if (pair.Value.Gen != 2)
            {
                continue;
            }
            foreach (string toId in pair.Value.Outgoing)
            {
                if (_heap.TryGetValue(toId, out var toNode) && toNode.Gen < 2)
                {
                    if (!_remembered.TryGetValue(pair.Key, out var targets))
                    {
                        targets = new HashSet<string>(StringComparer.Ordinal);
                        _remembered[pair.Key] = targets;
                    }
                    targets.Add(toId);
                }
            }
        }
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
        if (sizeBytes < 1 || sizeBytes > _edenCapacityBytes)
        {
            throw new ArgumentOutOfRangeException(nameof(sizeBytes), "sizeBytes must be between 1 and EdenCapacityBytes");
        }
        _heap[id] = new GenNode { SizeBytes = sizeBytes, Gen = 0, Age = 0 };
    }

    public void AddRoot(string id)
    {
        _ = RequireNode(id);
        _roots.Add(id);
    }

    public void RemoveRoot(string id)
    {
        _ = RequireNode(id);
        _roots.Remove(id);
    }

    public void AddReference(string fromId, string toId)
    {
        var from = RequireNode(fromId);
        var to = RequireNode(toId);
        from.Outgoing.Add(toId);
        if (from.Gen == 2 && to.Gen < 2)
        {
            if (!_remembered.TryGetValue(fromId, out var targets))
            {
                targets = new HashSet<string>(StringComparer.Ordinal);
                _remembered[fromId] = targets;
            }
            targets.Add(toId);
        }
    }

    public void RemoveReference(string fromId, string toId)
    {
        var from = RequireNode(fromId);
        _ = RequireNode(toId);
        from.Outgoing.Remove(toId);
        if (_remembered.TryGetValue(fromId, out var targets))
        {
            targets.Remove(toId);
            if (targets.Count == 0)
            {
                _remembered.Remove(fromId);
            }
        }
    }

    public MinorCollectResult MinorCollect()
    {
        _minorCollections++;
        var markedYoung = new HashSet<string>(StringComparer.Ordinal);
        var queue = new Queue<string>();

        foreach (string rootId in _roots)
        {
            if (_heap.TryGetValue(rootId, out var node) && node.Gen < 2 && markedYoung.Add(rootId))
            {
                queue.Enqueue(rootId);
            }
        }

        int rememberedScanned = 0;
        foreach (var pair in _remembered)
        {
            if (!_heap.TryGetValue(pair.Key, out var fromNode) || fromNode.Gen != 2)
            {
                continue;
            }
            foreach (string toId in pair.Value)
            {
                if (_heap.TryGetValue(toId, out var toNode) && toNode.Gen < 2)
                {
                    rememberedScanned++;
                    if (markedYoung.Add(toId))
                    {
                        queue.Enqueue(toId);
                    }
                }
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
                if (_heap.TryGetValue(nxtId, out var nxt) && nxt.Gen < 2 && markedYoung.Add(nxtId))
                {
                    queue.Enqueue(nxtId);
                }
            }
        }

        var deadYoung = new List<string>();
        int reclaimedBytes = 0;
        foreach (var pair in _heap)
        {
            if (pair.Value.Gen < 2 && !markedYoung.Contains(pair.Key))
            {
                deadYoung.Add(pair.Key);
                reclaimedBytes += pair.Value.SizeBytes;
            }
        }

        for (int i = 0; i < deadYoung.Count; i++)
        {
            string deadId = deadYoung[i];
            _heap.Remove(deadId);
            _roots.Remove(deadId);
        }

        foreach (var node in _heap.Values)
        {
            for (int i = 0; i < deadYoung.Count; i++)
            {
                node.Outgoing.Remove(deadYoung[i]);
            }
        }

        var promoted = new List<string>();
        foreach (string id in markedYoung)
        {
            var node = _heap[id];
            node.Age++;
            if (node.Age >= _promotionAge)
            {
                node.Gen = 2;
                promoted.Add(id);
                _totalPromotions++;
            }
            else
            {
                node.Gen = 1;
            }
        }

        RebuildRemembered();
        promoted.Sort(StringComparer.Ordinal);
        return new MinorCollectResult(
            deadYoung.Count,
            reclaimedBytes,
            promoted.Count,
            promoted.ToArray(),
            rememberedScanned
        );
    }

    public MajorCollectResult MajorCollect()
    {
        _majorCollections++;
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

        var dead = new List<string>();
        int reclaimedBytes = 0;
        foreach (var pair in _heap)
        {
            if (!marked.Contains(pair.Key))
            {
                dead.Add(pair.Key);
                reclaimedBytes += pair.Value.SizeBytes;
            }
        }

        for (int i = 0; i < dead.Count; i++)
        {
            string deadId = dead[i];
            _heap.Remove(deadId);
            _roots.Remove(deadId);
        }

        int liveBytes = 0;
        foreach (var node in _heap.Values)
        {
            liveBytes += node.SizeBytes;
            for (int i = 0; i < dead.Count; i++)
            {
                node.Outgoing.Remove(dead[i]);
            }
        }

        RebuildRemembered();
        return new MajorCollectResult(dead.Count, reclaimedBytes, _heap.Count, liveBytes);
    }

    public GenerationalStats Stats()
    {
        int g0 = 0;
        int g1 = 0;
        int g2 = 0;
        foreach (var node in _heap.Values)
        {
            if (node.Gen == 0) g0++;
            else if (node.Gen == 1) g1++;
            else g2++;
        }
        int remSize = 0;
        foreach (var targets in _remembered.Values)
        {
            remSize += targets.Count;
        }
        return new GenerationalStats(
            g0,
            g1,
            g2,
            remSize,
            _minorCollections,
            _majorCollections,
            _totalPromotions
        );
    }
}
