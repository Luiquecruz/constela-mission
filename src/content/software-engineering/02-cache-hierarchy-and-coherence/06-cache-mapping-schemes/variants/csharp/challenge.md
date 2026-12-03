Implement `CacheGeometry`, `DecodedAddress`, `ConflictReport`, and `CacheMapper` in C# modeling set-associative address decoding and conflict detection:

```csharp
public record CacheGeometry(int CacheSizeBytes, int LineSizeBytes, int Ways);
public record DecodedAddress(long Tag, int SetIndex, int Offset, int SetCount);
public record ConflictReport(int MaxOccupancy, IReadOnlyList<int> ConflictingSets);

public static class CacheMapper
{
    public static DecodedAddress DecodeAddress(long address, CacheGeometry config)
    public static ConflictReport DetectSetConflicts(IReadOnlyList<long> addresses, CacheGeometry config)
}
```

- Validate that `address >= 0`, `config` is non-null, and `CacheSizeBytes`, `LineSizeBytes`, and `Ways` are positive powers of two with `CacheSizeBytes >= (long)LineSizeBytes * Ways` (throw `ArgumentNullException` or `ArgumentOutOfRangeException` / `ArgumentException`).
- `DecodeAddress`: `setCount = CacheSizeBytes / (LineSizeBytes * Ways)`, `lineIndex = address / LineSizeBytes`, `offset = (int)(address % LineSizeBytes)`, `setIndex = (int)(lineIndex % setCount)`, `tag = lineIndex / setCount`.
- `DetectSetConflicts`: groups distinct `Tag` values per `SetIndex` and returns `MaxOccupancy` (`0` if empty) plus ascending `ConflictingSets` where distinct tag count strictly exceeds `config.Ways`.
