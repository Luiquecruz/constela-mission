#nullable enable

public sealed class RingBuffer
{
    private const int MaxCapacity = 100_000;
    private readonly int[] _buffer;
    private readonly string _overflowPolicy;
    private int _head;
    private int _tail;
    private int _size;
    private int _droppedCount;

    public RingBuffer(int capacity, string overflowPolicy = "reject")
    {
        if (capacity < 1 || capacity > MaxCapacity)
        {
            throw new ArgumentOutOfRangeException(nameof(capacity), "Capacity must be between 1 and 100,000.");
        }
        if (overflowPolicy != "reject" && overflowPolicy != "overwrite")
        {
            throw new ArgumentException("Overflow policy must be 'reject' or 'overwrite'.", nameof(overflowPolicy));
        }
        Capacity = capacity;
        _overflowPolicy = overflowPolicy;
        _buffer = new int[capacity];
    }

    public int Size => _size;
    public int Capacity { get; }
    public int DroppedCount => _droppedCount;
    public bool IsEmpty => _size == 0;
    public bool IsFull => _size == Capacity;

    public bool Enqueue(int value)
    {
        if (_size == Capacity)
        {
            _droppedCount++;
            if (_overflowPolicy == "reject")
            {
                return false;
            }
            _buffer[_tail] = value;
            _tail = (_tail + 1) % Capacity;
            _head = (_head + 1) % Capacity;
            return true;
        }

        _buffer[_tail] = value;
        _tail = (_tail + 1) % Capacity;
        _size++;
        return true;
    }

    public int? Dequeue()
    {
        if (_size == 0)
        {
            return null;
        }
        int value = _buffer[_head];
        _head = (_head + 1) % Capacity;
        _size--;
        return value;
    }

    public int? Peek() => _size == 0 ? null : _buffer[_head];

    public IReadOnlyList<int> Snapshot()
    {
        var result = new List<int>(_size);
        for (int i = 0; i < _size; i++)
        {
            result.Add(_buffer[(_head + i) % Capacity]);
        }
        return result;
    }
}
