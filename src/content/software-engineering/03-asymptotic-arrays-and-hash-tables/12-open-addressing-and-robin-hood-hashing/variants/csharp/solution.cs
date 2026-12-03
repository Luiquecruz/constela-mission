#nullable enable
using System.Text;

public record InsertResult(int Probes, int Swaps);
public record LookupResult(bool Found, string? Value, int Probes);
public record TableStats(int Size, int Capacity, int Tombstones, int MaxProbeDistance);

public sealed class OpenAddressingTable
{
    private const int MaxCapacity = 100_000;

    private sealed class Slot
    {
        public bool IsTombstone { get; init; }
        public string Key { get; init; } = string.Empty;
        public string Value { get; set; } = string.Empty;
        public int Psl { get; init; }
    }

    private readonly int _capacity;
    private readonly string _strategy;
    private readonly Func<string, uint> _hashFn;
    private readonly Dictionary<int, Slot> _slots = new();
    private int _size;
    private int _tombstones;
    private bool _hasReusedTombstone;

    public OpenAddressingTable(
        int capacity,
        string strategy = "linear",
        Func<string, uint>? hashFn = null)
    {
        if (capacity < 1 || capacity > MaxCapacity)
        {
            throw new ArgumentOutOfRangeException(nameof(capacity), "Capacity must be between 1 and 100,000.");
        }
        if (strategy != "linear" && strategy != "robin-hood")
        {
            throw new ArgumentException("Strategy must be 'linear' or 'robin-hood'.", nameof(strategy));
        }
        _capacity = capacity;
        _strategy = strategy;
        _hashFn = hashFn ?? DefaultFnv1a32;
    }

    private static uint DefaultFnv1a32(string key)
    {
        uint hash = 0x811c9dc5u;
        foreach (byte b in Encoding.UTF8.GetBytes(key))
        {
            unchecked
            {
                hash ^= b;
                hash *= 0x01000193u;
            }
        }
        return hash;
    }

    private int HomeIndex(string key)
    {
        ArgumentNullException.ThrowIfNull(key);
        return (int)(_hashFn(key) % (uint)_capacity);
    }

    private (bool Found, int SlotIndex, int Probes, int? FirstTombstone, int StopIndex) ProbeExisting(string key)
    {
        int home = HomeIndex(key);
        int? firstTombstone = null;

        for (int dist = 0; dist < _capacity; dist++)
        {
            int idx = (home + dist) % _capacity;
            if (!_slots.TryGetValue(idx, out var slot))
            {
                return (false, idx, dist + 1, firstTombstone, idx);
            }
            if (slot.IsTombstone)
            {
                firstTombstone ??= idx;
                continue;
            }
            if (slot.Key == key)
            {
                return (true, idx, dist + 1, firstTombstone, idx);
            }
            if (_strategy == "robin-hood" && !_hasReusedTombstone && slot.Psl < dist)
            {
                return (false, idx, dist + 1, firstTombstone, idx);
            }
        }

        return (false, -1, _capacity, firstTombstone, -1);
    }

    public InsertResult Insert(string key, string value)
    {
        ArgumentNullException.ThrowIfNull(value);

        var search = ProbeExisting(key);
        if (search.Found)
        {
            _slots[search.SlotIndex].Value = value;
            return new InsertResult(search.Probes, 0);
        }

        if (_size == _capacity)
        {
            throw new InvalidOperationException("Hash table is full.");
        }

        int home = HomeIndex(key);
        if (_strategy == "linear")
        {
            int target = search.FirstTombstone ?? search.StopIndex;
            if (_slots.TryGetValue(target, out var prev) && prev.IsTombstone)
            {
                _tombstones--;
            }
            int psl = (target - home + _capacity) % _capacity;
            _slots[target] = new Slot { IsTombstone = false, Key = key, Value = value, Psl = psl };
            _size++;
            return new InsertResult(search.Probes, 0);
        }

        string curKey = key;
        string curValue = value;
        int curDist = 0;
        int curIdx = home;
        int probes = 0;
        int swaps = 0;

        for (int step = 0; step < _capacity; step++)
        {
            probes++;
            if (!_slots.TryGetValue(curIdx, out var slot) || slot.IsTombstone)
            {
                if (slot is not null && slot.IsTombstone)
                {
                    _tombstones--;
                    _hasReusedTombstone = true;
                }
                _slots[curIdx] = new Slot { IsTombstone = false, Key = curKey, Value = curValue, Psl = curDist };
                _size++;
                return new InsertResult(probes, swaps);
            }

            if (slot.Psl < curDist)
            {
                string dKey = slot.Key;
                string dVal = slot.Value;
                int dPsl = slot.Psl;
                _slots[curIdx] = new Slot { IsTombstone = false, Key = curKey, Value = curValue, Psl = curDist };
                curKey = dKey;
                curValue = dVal;
                curDist = dPsl + 1;
                swaps++;
            }
            else
            {
                curDist++;
            }

            curIdx = (curIdx + 1) % _capacity;
        }

        throw new InvalidOperationException("Unable to insert entry.");
    }

    public LookupResult Get(string key)
    {
        var search = ProbeExisting(key);
        if (!search.Found)
        {
            return new LookupResult(false, null, search.Probes);
        }
        return new LookupResult(true, _slots[search.SlotIndex].Value, search.Probes);
    }

    public bool Delete(string key)
    {
        var search = ProbeExisting(key);
        if (!search.Found)
        {
            return false;
        }
        _slots[search.SlotIndex] = new Slot { IsTombstone = true };
        _tombstones++;
        _size--;
        return true;
    }

    public TableStats Stats()
    {
        int maxPsl = 0;
        foreach (var slot in _slots.Values)
        {
            if (!slot.IsTombstone && slot.Psl > maxPsl)
            {
                maxPsl = slot.Psl;
            }
        }
        return new TableStats(_size, _capacity, _tombstones, maxPsl);
    }
}
