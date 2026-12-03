using Dojo;

public static class MinPriorityQueueTests
{
    [Test("extracts items in ascending priority order with fifo tie breaking")]
    public static void ExtractsAscendingWithFifoTies()
    {
        var pq = new MinPriorityQueue();
        Assert.Equal(true, pq.IsEmpty);
        Assert.Equal(null, pq.Peek());
        Assert.Equal(null, pq.Pop());

        Assert.Equal(0, pq.Push("t1", 5));
        Assert.Equal(1, pq.Push("t2", 2));
        Assert.Equal(0, pq.Push("t3", 5));
        Assert.Equal(2, pq.Push("t4", 1));
        Assert.Equal(0, pq.Push("t5", 5));

        Assert.Equal(5, pq.Size);
        Assert.Equal(new QueueItem("t4", 1), pq.Peek());

        var drained = new List<QueueItem>();
        while (!pq.IsEmpty)
        {
            drained.Add(pq.Pop()!);
        }
        Assert.SequenceEqual(
            new[]
            {
                new QueueItem("t4", 1),
                new QueueItem("t2", 2),
                new QueueItem("t1", 5),
                new QueueItem("t3", 5),
                new QueueItem("t5", 5),
            },
            drained);
    }

    // beginner mistake: sifting down against the left child instead of the smaller of both children
    [Test("selects the smaller child when restoring heap order during pop")]
    public static void SelectsSmallerChildOnSiftDown()
    {
        var pq = new MinPriorityQueue();
        pq.Push("root", 1);
        pq.Push("left", 10);
        pq.Push("right", 2);
        pq.Push("leaf", 8);

        Assert.Equal(new QueueItem("root", 1), pq.Pop());
        Assert.Equal(new QueueItem("right", 2), pq.Peek());
        Assert.Equal(new QueueItem("right", 2), pq.Pop());
        Assert.Equal(new QueueItem("leaf", 8), pq.Pop());
        Assert.Equal(new QueueItem("left", 10), pq.Pop());
    }

    [Test("selects top k urgent tasks without sorting unrelated items")]
    public static void SelectsTopKUrgentTasks()
    {
        var top = PriorityScheduler.ScheduleTopK(
            new[]
            {
                new QueueItem("low", 50),
                new QueueItem("critical-a", 1),
                new QueueItem("med", 10),
                new QueueItem("critical-b", 1),
            },
            3);
        Assert.SequenceEqual(
            new[]
            {
                new QueueItem("critical-a", 1),
                new QueueItem("critical-b", 1),
                new QueueItem("med", 10),
            },
            top);
        Assert.SequenceEqual(Array.Empty<QueueItem>(), PriorityScheduler.ScheduleTopK(Array.Empty<QueueItem>(), 5));
    }

    [Test("rejects invalid priorities, non string identifiers, and negative limits")]
    public static void RejectsInvalidInputs()
    {
        var pq = new MinPriorityQueue();
        Assert.Throws<ArgumentException>(() => pq.Push("", 1));
        Assert.Throws<ArgumentOutOfRangeException>(() => pq.Push("ok", double.NaN));
        Assert.Throws<ArgumentOutOfRangeException>(() => PriorityScheduler.ScheduleTopK(Array.Empty<QueueItem>(), -1));
    }
}
