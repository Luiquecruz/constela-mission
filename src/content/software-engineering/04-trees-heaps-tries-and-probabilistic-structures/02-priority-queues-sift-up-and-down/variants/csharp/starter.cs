#nullable enable

public record QueueItem(string Id, double Priority);

public sealed class MinPriorityQueue
{
    public int Size => 0;
    public bool IsEmpty => true;

    public int Push(string id, double priority)
    {
        // TODO: validate inputs, insert with monotonic seq, sift up, return swap count
        return 0;
    }

    public QueueItem? Pop()
    {
        // TODO: extract root, promote tail, sift down against smaller child
        return null;
    }

    public QueueItem? Peek()
    {
        // TODO: return min item or null
        return null;
    }
}

public static class PriorityScheduler
{
    public static IReadOnlyList<QueueItem> ScheduleTopK(IReadOnlyList<QueueItem> items, int k)
    {
        // TODO: validate items and k >= 0, push into MinPriorityQueue, extract top k
        return Array.Empty<QueueItem>();
    }
}
