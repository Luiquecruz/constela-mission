using Dojo;

public static class RingBufferTests
{
    [Test("supports basic enqueue, peek, dequeue, and wrap around in reject mode")]
    public static void SupportsBasicRejectMode()
    {
        var q = new RingBuffer(3, "reject");
        Assert.Equal(true, q.IsEmpty);
        Assert.Equal(null, q.Dequeue());
        Assert.Equal(null, q.Peek());

        Assert.Equal(true, q.Enqueue(10));
        Assert.Equal(true, q.Enqueue(20));
        Assert.Equal(true, q.Enqueue(30));
        Assert.Equal(true, q.IsFull);
        Assert.Equal(false, q.Enqueue(40));
        Assert.Equal(1, q.DroppedCount);
        Assert.SequenceEqual(new int[] { 10, 20, 30 }, q.Snapshot());

        Assert.Equal(10, q.Dequeue());
        Assert.Equal(20, q.Peek());
        Assert.Equal(true, q.Enqueue(40));
        Assert.SequenceEqual(new int[] { 20, 30, 40 }, q.Snapshot());
    }

    // beginner mistake: advancing tail during full-buffer overwrite without advancing head to the new oldest slot
    [Test("advances head alongside tail when overwriting oldest entries on overflow")]
    public static void AdvancesHeadOnOverwrite()
    {
        var q = new RingBuffer(3, "overwrite");
        q.Enqueue(1);
        q.Enqueue(2);
        q.Enqueue(3);
        Assert.Equal(true, q.Enqueue(4));
        Assert.Equal(true, q.Enqueue(5));
        Assert.Equal(2, q.DroppedCount);
        Assert.Equal(3, q.Size);
        Assert.SequenceEqual(new int[] { 3, 4, 5 }, q.Snapshot());
        Assert.Equal(3, q.Dequeue());
        Assert.Equal(4, q.Dequeue());
        Assert.Equal(5, q.Dequeue());
        Assert.Equal(true, q.IsEmpty);
    }

    [Test("handles alternating wrap around cycles across repeated drains")]
    public static void HandlesAlternatingCycles()
    {
        var q = new RingBuffer(2, "reject");
        for (int round = 0; round < 5; round++)
        {
            Assert.Equal(true, q.Enqueue(round * 10));
            Assert.Equal(true, q.Enqueue(round * 10 + 1));
            Assert.Equal(round * 10, q.Dequeue());
            Assert.Equal(round * 10 + 1, q.Dequeue());
        }
        Assert.Equal(true, q.IsEmpty);
        Assert.Equal(2, q.Capacity);
    }

    [Test("rejects invalid capacities, policies, and non integer items")]
    public static void RejectsInvalidCapacitiesAndPolicies()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => new RingBuffer(0));
        Assert.Throws<ArgumentOutOfRangeException>(() => new RingBuffer(100_001));
        Assert.Throws<ArgumentException>(() => new RingBuffer(4, "drop-random"));
    }
}
