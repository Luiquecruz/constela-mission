#nullable enable

public record CacheGeometry(int CacheSizeBytes, int LineSizeBytes, int Ways);
public record DecodedAddress(long Tag, int SetIndex, int Offset, int SetCount);
public record ConflictReport(int MaxOccupancy, IReadOnlyList<int> ConflictingSets);

public static class CacheMapper
{
    public static DecodedAddress DecodeAddress(long address, CacheGeometry config)
    {
        // TODO: validate inputs/geometry and decode address into tag, setIndex, offset, setCount
        return new DecodedAddress(0, 0, 0, 1);
    }

    public static ConflictReport DetectSetConflicts(IReadOnlyList<long> addresses, CacheGeometry config)
    {
        // TODO: track distinct tags per setIndex and report sets exceeding config.Ways
        return new ConflictReport(0, Array.Empty<int>());
    }
}
