#nullable enable

public record QueueItem(string Id, double Priority);

public sealed class MinPriorityQueue
{
    private readonly record struct HeapNode(string Id, double Priority, long Seq);

    private readonly List<HeapNode> _heap = new();
    private long _nextSeq;

    public int Size => _heap.Count;
    public bool IsEmpty => _heap.Count == 0;

    private static bool ComesBefore(HeapNode a, HeapNode b)
    {
        if (a.Priority != b.Priority)
        {
            return a.Priority < b.Priority;
        }
        return a.Seq < b.Seq;
    }

    public int Push(string id, double priority)
    {
        if (string.IsNullOrEmpty(id))
        {
            throw new ArgumentException("Id must be a non-empty string.", nameof(id));
        }
        if (!double.IsFinite(priority))
        {
            throw new ArgumentOutOfRangeException(nameof(priority), "Priority must be finite.");
        }

        _heap.Add(new HeapNode(id, priority, _nextSeq++));
        int idx = _heap.Count - 1;
        int swaps = 0;

        while (idx > 0)
        {
            int parent = (idx - 1) / 2;
            if (!ComesBefore(_heap[idx], _heap[parent]))
            {
                break;
            }
            (_heap[parent], _heap[idx]) = (_heap[idx], _heap[parent]);
            idx = parent;
            swaps++;
        }

        return swaps;
    }

    public QueueItem? Pop()
    {
        if (_heap.Count == 0)
        {
            return null;
        }
        var root = _heap[0];
        var tail = _heap[^1];
        _heap.RemoveAt(_heap.Count - 1);
        if (_heap.Count > 0)
        {
            _heap[0] = tail;
            SiftDown(0);
        }
        return new QueueItem(root.Id, root.Priority);
    }

    public QueueItem? Peek() =>
        _heap.Count == 0 ? null : new QueueItem(_heap[0].Id, _heap[0].Priority);

    private void SiftDown(int idx)
    {
        int len = _heap.Count;
        while (true)
        {
            int left = 2 * idx + 1;
            int right = 2 * idx + 2;
            int smallest = idx;

            if (left < len && ComesBefore(_heap[left], _heap[smallest]))
            {
                smallest = left;
            }
            if (right < len && ComesBefore(_heap[right], _heap[smallest]))
            {
                smallest = right;
            }
            if (smallest == idx)
            {
                break;
            }
            (_heap[idx], _heap[smallest]) = (_heap[smallest], _heap[idx]);
            idx = smallest;
        }
    }
}

public static class PriorityScheduler
{
    private const int MaxItems = 100_000;

    public static IReadOnlyList<QueueItem> ScheduleTopK(IReadOnlyList<QueueItem> items, int k)
    {
        ArgumentNullException.ThrowIfNull(items);
        if (items.Count > MaxItems)
        {
            throw new ArgumentOutOfRangeException(nameof(items), "Items count must not exceed 100,000.");
        }
        if (k < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(k), "k must be non-negative.");
        }

        var pq = new MinPriorityQueue();
        foreach (var item in items)
        {
            ArgumentNullException.ThrowIfNull(item);
            pq.Push(item.Id, item.Priority);
        }

        int count = Math.Min(k, items.Count);
        var result = new List<QueueItem>(count);
        for (int i = 0; i < count; i++)
        {
            result.Add(pq.Pop()!);
        }
        return result;
    }
}
