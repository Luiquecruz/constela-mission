using System;
using System.Collections.Generic;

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
    private readonly int _totalBytes;
    private readonly int _alignmentBytes;
    private readonly string _strategy;
    private readonly List<(int Offset, int Size)> _freeList = new();
    private readonly Dictionary<int, (int Offset, int AllocatedSize, int InternalWaste)> _live = new();
    private int _nextId = 1;
    private int _usedBytes;
    private int _internalWasteTotal;

    public HeapAllocator(int totalBytes, int alignmentBytes = 8, string strategy = "first-fit")
    {
        if (alignmentBytes < 8 || alignmentBytes > 64 || (alignmentBytes & (alignmentBytes - 1)) != 0)
        {
            throw new ArgumentOutOfRangeException(nameof(alignmentBytes), "Alignment must be a power of two between 8 and 64");
        }
        if (totalBytes < alignmentBytes || totalBytes > 100_000_000 || totalBytes % alignmentBytes != 0)
        {
            throw new ArgumentOutOfRangeException(nameof(totalBytes), "TotalBytes must be divisible by AlignmentBytes");
        }
        if (strategy != "first-fit" && strategy != "best-fit")
        {
            throw new ArgumentException("Strategy must be first-fit or best-fit", nameof(strategy));
        }

        _totalBytes = totalBytes;
        _alignmentBytes = alignmentBytes;
        _strategy = strategy;
        _freeList.Add((0, totalBytes));
    }

    public MallocResult Malloc(int requestedBytes)
    {
        if (requestedBytes < 1 || requestedBytes > 100_000_000)
        {
            throw new ArgumentOutOfRangeException(nameof(requestedBytes), "RequestedBytes must be >= 1");
        }

        int allocatedSize = ((requestedBytes + _alignmentBytes - 1) / _alignmentBytes) * _alignmentBytes;
        int internalWaste = allocatedSize - requestedBytes;

        int chosenIdx = -1;
        if (_strategy == "first-fit")
        {
            for (int i = 0; i < _freeList.Count; i++)
            {
                if (_freeList[i].Size >= allocatedSize)
                {
                    chosenIdx = i;
                    break;
                }
            }
        }
        else
        {
            int bestSize = int.MaxValue;
            for (int i = 0; i < _freeList.Count; i++)
            {
                var block = _freeList[i];
                if (block.Size >= allocatedSize && block.Size < bestSize)
                {
                    bestSize = block.Size;
                    chosenIdx = i;
                }
            }
        }

        if (chosenIdx == -1)
        {
            return new MallocResult(false, null, null, 0, 0);
        }

        var target = _freeList[chosenIdx];
        int allocOffset = target.Offset;
        if (target.Size > allocatedSize)
        {
            _freeList[chosenIdx] = (target.Offset + allocatedSize, target.Size - allocatedSize);
        }
        else
        {
            _freeList.RemoveAt(chosenIdx);
        }

        int blockId = _nextId++;
        _live[blockId] = (allocOffset, allocatedSize, internalWaste);
        _usedBytes += allocatedSize;
        _internalWasteTotal += internalWaste;

        return new MallocResult(true, blockId, allocOffset, allocatedSize, internalWaste);
    }

    public void Free(int blockId)
    {
        if (!_live.TryGetValue(blockId, out var block))
        {
            throw new ArgumentException("Unknown or already-freed blockId", nameof(blockId));
        }

        _live.Remove(blockId);
        _usedBytes -= block.AllocatedSize;
        _internalWasteTotal -= block.InternalWaste;

        int insertIdx = 0;
        while (insertIdx < _freeList.Count && _freeList[insertIdx].Offset < block.Offset)
        {
            insertIdx++;
        }
        _freeList.Insert(insertIdx, (block.Offset, block.AllocatedSize));

        if (insertIdx + 1 < _freeList.Count)
        {
            var curr = _freeList[insertIdx];
            var next = _freeList[insertIdx + 1];
            if (curr.Offset + curr.Size == next.Offset)
            {
                _freeList[insertIdx] = (curr.Offset, curr.Size + next.Size);
                _freeList.RemoveAt(insertIdx + 1);
            }
        }
        if (insertIdx - 1 >= 0)
        {
            var prev = _freeList[insertIdx - 1];
            var curr = _freeList[insertIdx];
            if (prev.Offset + prev.Size == curr.Offset)
            {
                _freeList[insertIdx - 1] = (prev.Offset, prev.Size + curr.Size);
                _freeList.RemoveAt(insertIdx);
            }
        }
    }

    public HeapStats Stats()
    {
        int freeBytes = _totalBytes - _usedBytes;
        int largestFree = 0;
        for (int i = 0; i < _freeList.Count; i++)
        {
            if (_freeList[i].Size > largestFree)
            {
                largestFree = _freeList[i].Size;
            }
        }
        double extRatio = freeBytes == 0 ? 0.0 : 1.0 - ((double)largestFree / freeBytes);
        return new HeapStats(
            _totalBytes,
            _usedBytes,
            freeBytes,
            _live.Count,
            _freeList.Count,
            largestFree,
            _internalWasteTotal,
            extRatio
        );
    }
}
