Implement `TransferSummary` and `CacheLineMath` in C# modeling cache-line alignment and transfer coalescing:

```csharp
public record TransferSummary(int TotalAccesses, int LineTransfers, int CoalescedHits);

public static class CacheLineMath
{
    public static long CacheLineIndex(long byteAddress, int lineSizeBytes = 64)
    public static TransferSummary CountLineTransfers(IReadOnlyList<long> addresses, int lineSizeBytes = 64)
    public static long MeasureSpanLines(long startAddress, long byteLength, int lineSizeBytes = 64)
}
```

- `CacheLineIndex`: returns `byteAddress / lineSizeBytes`. Throws `ArgumentOutOfRangeException` if `byteAddress < 0` or `lineSizeBytes` is not a positive power of two.
- `CountLineTransfers`: simulates a one-line streaming cache buffer over `addresses` in order (`0` transfers for empty input; increments `LineTransfers` whenever the line index changes from the previous access, else increments `CoalescedHits`). Throws `ArgumentNullException` if `addresses` is `null` and `ArgumentOutOfRangeException` on invalid addresses or `lineSizeBytes`.
- `MeasureSpanLines`: returns `0` when `byteLength == 0`, else `CacheLineIndex(checked(startAddress + byteLength - 1), lineSizeBytes) - CacheLineIndex(startAddress, lineSizeBytes) + 1`. Throws `ArgumentOutOfRangeException` if `byteLength < 0` or inputs are invalid.
