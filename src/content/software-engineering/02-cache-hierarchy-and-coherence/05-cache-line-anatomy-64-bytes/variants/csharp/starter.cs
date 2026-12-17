#nullable enable

public record TransferSummary(int TotalAccesses, int LineTransfers, int CoalescedHits);

public static class CacheLineMath
{
    public static long CacheLineIndex(long byteAddress, int lineSizeBytes = 64)
    {
        // TODO: validate byteAddress >= 0 and power-of-two lineSizeBytes, then return aligned line index
        return 0;
    }

    public static TransferSummary CountLineTransfers(IReadOnlyList<long> addresses, int lineSizeBytes = 64)
    {
        // TODO: validate addresses and lineSizeBytes, then count transfers vs coalesced hits
        return new TransferSummary(0, 0, 0);
    }

    public static long MeasureSpanLines(long startAddress, long byteLength, int lineSizeBytes = 64)
    {
        // TODO: validate inputs and return how many aligned lines [startAddress, startAddress + byteLength) touches
        return 0;
    }
}
