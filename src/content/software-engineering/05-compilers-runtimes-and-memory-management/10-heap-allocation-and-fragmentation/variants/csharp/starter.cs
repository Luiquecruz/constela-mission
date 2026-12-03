using System;

public sealed record MallocResult(
    bool Allocated,
    int? BlockId,
    int? Offset,
    int AllocatedSize,
    int InternalWaste
);

public sealed record HeapStats(
    int TotalBytes,
    int UsedBytes,
    int FreeBytes,
    int LiveBlocks,
    int FreeBlockCount,
    int LargestFreeBlock,
    int InternalFragmentationBytes,
    double ExternalFragmentationRatio
);

public sealed class HeapAllocator
{
    public HeapAllocator(int totalBytes, int alignmentBytes = 8, string strategy = "first-fit")
    {
        throw new NotImplementedException();
    }

    public MallocResult Malloc(int requestedBytes)
    {
        throw new NotImplementedException();
    }

    public void Free(int blockId)
    {
        throw new NotImplementedException();
    }

    public HeapStats Stats()
    {
        throw new NotImplementedException();
    }
}
