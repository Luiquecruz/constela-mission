#nullable enable

public record TransferSummary(int TotalAccesses, int LineTransfers, int CoalescedHits);

public static class CacheLineMath
{
    private static void ValidateLineSize(int lineSizeBytes)
    {
        if (lineSizeBytes < 1 || (lineSizeBytes & (lineSizeBytes - 1)) != 0)
        {
            throw new ArgumentOutOfRangeException(nameof(lineSizeBytes), "Line size must be a positive power of two.");
        }
    }

    private static void ValidateAddress(long byteAddress, string paramName)
    {
        if (byteAddress < 0)
        {
            throw new ArgumentOutOfRangeException(paramName, "Address must be non-negative.");
        }
    }

    public static long CacheLineIndex(long byteAddress, int lineSizeBytes = 64)
    {
        ValidateAddress(byteAddress, nameof(byteAddress));
        ValidateLineSize(lineSizeBytes);
        return byteAddress / lineSizeBytes;
    }

    public static TransferSummary CountLineTransfers(IReadOnlyList<long> addresses, int lineSizeBytes = 64)
    {
        ArgumentNullException.ThrowIfNull(addresses);
        ValidateLineSize(lineSizeBytes);

        int lineTransfers = 0;
        int coalescedHits = 0;
        long? prevLine = null;

        foreach (long address in addresses)
        {
            long line = CacheLineIndex(address, lineSizeBytes);
            if (prevLine is null || line != prevLine.Value)
            {
                lineTransfers++;
                prevLine = line;
            }
            else
            {
                coalescedHits++;
            }
        }

        return new TransferSummary(addresses.Count, lineTransfers, coalescedHits);
    }

    public static long MeasureSpanLines(long startAddress, long byteLength, int lineSizeBytes = 64)
    {
        ValidateAddress(startAddress, nameof(startAddress));
        ValidateLineSize(lineSizeBytes);
        if (byteLength < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(byteLength), "Byte length must be non-negative.");
        }
        if (byteLength == 0)
        {
            return 0;
        }
        long lastByte = checked(startAddress + byteLength - 1);
        return CacheLineIndex(lastByte, lineSizeBytes) - CacheLineIndex(startAddress, lineSizeBytes) + 1;
    }
}
