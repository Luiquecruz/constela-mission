#nullable enable

public record InsertResult(int Probes, int Swaps);
public record LookupResult(bool Found, string? Value, int Probes);
public record TableStats(int Size, int Capacity, int Tombstones, int MaxProbeDistance);

public sealed class OpenAddressingTable
{
    public OpenAddressingTable(
        int capacity,
        string strategy = "linear",
        Func<string, uint>? hashFn = null)
    {
        // TODO: validate capacity (1..100_000) and strategy and initialize storage
    }

    public InsertResult Insert(string key, string value)
    {
        // TODO: insert or update entry with linear or robin-hood probing
        return new InsertResult(0, 0);
    }

    public LookupResult Get(string key)
    {
        // TODO: probe from home skipping tombstones and stopping at EMPTY or robin-hood early bound
        return new LookupResult(false, null, 0);
    }

    public bool Delete(string key)
    {
        // TODO: replace matching slot with tombstone marker
        return false;
    }

    public TableStats Stats()
    {
        // TODO: return Size, Capacity, Tombstones, MaxProbeDistance
        return new TableStats(0, 0, 0, 0);
    }
}
