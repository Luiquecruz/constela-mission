#nullable enable

public sealed class RingBuffer
{
    public RingBuffer(int capacity, string overflowPolicy = "reject")
    {
        // TODO: validate capacity and overflowPolicy and allocate fixed backing array
    }

    public int Size => 0;
    public int Capacity => 0;
    public int DroppedCount => 0;
    public bool IsEmpty => true;
    public bool IsFull => false;

    public bool Enqueue(int value)
    {
        // TODO: handle normal write, reject overflow, and overwrite overflow with head+tail wrap
        return false;
    }

    public int? Dequeue()
    {
        // TODO: remove and return oldest item or null when empty
        return null;
    }

    public int? Peek()
    {
        // TODO: return oldest item or null when empty
        return null;
    }

    public IReadOnlyList<int> Snapshot()
    {
        // TODO: return elements in FIFO order from head
        return Array.Empty<int>();
    }
}
