#nullable enable

public record CacheGeometry(int CacheSizeBytes, int LineSizeBytes, int Ways);
public record DecodedAddress(long Tag, int SetIndex, int Offset, int SetCount);
public record ConflictReport(int MaxOccupancy, IReadOnlyList<int> ConflictingSets);

public static class CacheMapper
{
    private static bool IsPowerOfTwo(int value) => value >= 1 && (value & (value - 1)) == 0;

    private static int ValidateConfig(CacheGeometry config)
    {
        ArgumentNullException.ThrowIfNull(config);
        if (!IsPowerOfTwo(config.CacheSizeBytes) || !IsPowerOfTwo(config.LineSizeBytes) || !IsPowerOfTwo(config.Ways))
        {
            throw new ArgumentOutOfRangeException(nameof(config), "CacheSizeBytes, LineSizeBytes, and Ways must be positive powers of two.");
        }
        long setBytes = (long)config.LineSizeBytes * config.Ways;
        if (config.CacheSizeBytes < setBytes)
        {
            throw new ArgumentOutOfRangeException(nameof(config), "CacheSizeBytes must be at least LineSizeBytes * Ways.");
        }
        return (int)(config.CacheSizeBytes / setBytes);
    }

    public static DecodedAddress DecodeAddress(long address, CacheGeometry config)
    {
        int setCount = ValidateConfig(config);
        if (address < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(address), "Address must be non-negative.");
        }
        long lineIndex = address / config.LineSizeBytes;
        int offset = (int)(address % config.LineSizeBytes);
        int setIndex = (int)(lineIndex % setCount);
        long tag = lineIndex / setCount;
        return new DecodedAddress(tag, setIndex, offset, setCount);
    }

    public static ConflictReport DetectSetConflicts(IReadOnlyList<long> addresses, CacheGeometry config)
    {
        ArgumentNullException.ThrowIfNull(addresses);
        ValidateConfig(config);

        var sets = new Dictionary<int, HashSet<long>>();
        foreach (long address in addresses)
        {
            DecodedAddress decoded = DecodeAddress(address, config);
            if (!sets.TryGetValue(decoded.SetIndex, out HashSet<long>? tags))
            {
                tags = new HashSet<long>();
                sets[decoded.SetIndex] = tags;
            }
            tags.Add(decoded.Tag);
        }

        int maxOccupancy = 0;
        var conflictingSets = new List<int>();
        foreach (var entry in sets)
        {
            if (entry.Value.Count > maxOccupancy)
            {
                maxOccupancy = entry.Value.Count;
            }
            if (entry.Value.Count > config.Ways)
            {
                conflictingSets.Add(entry.Key);
            }
        }
        conflictingSets.Sort();
        return new ConflictReport(maxOccupancy, conflictingSets);
    }
}
