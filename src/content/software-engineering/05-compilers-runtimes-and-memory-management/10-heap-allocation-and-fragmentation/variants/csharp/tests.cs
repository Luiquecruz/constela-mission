using System;
using Dojo;

public static class HeapAllocatorTests
{
    [Test("allocates aligned blocks and reports internal and external fragmentation")]
    public static void AllocatesAndReportsFragmentation()
    {
        var heap = new HeapAllocator(128, 16, "first-fit");
        var a = heap.Malloc(19);
        var b = heap.Malloc(16);
        var c = heap.Malloc(48);
        var d = heap.Malloc(32);

        Assert.Equal(new MallocResult(true, 1, 0, 32, 13), a);
        Assert.Equal(96, d.Offset!.Value);
        Assert.Equal(0.0, heap.Stats().ExternalFragmentationRatio, 1e-9);

        heap.Free(a.BlockId!.Value);
        heap.Free(c.BlockId!.Value);
        var st = heap.Stats();
        Assert.Equal(48, st.UsedBytes);
        Assert.Equal(80, st.FreeBytes);
        Assert.Equal(2, st.FreeBlockCount);
        Assert.Equal(48, st.LargestFreeBlock);
        Assert.Equal(0, st.InternalFragmentationBytes);
        Assert.Equal(1.0 - (48.0 / 80.0), st.ExternalFragmentationRatio, 1e-9);

        Assert.Equal(new MallocResult(false, null, null, 0, 0), heap.Malloc(64));
    }

    // beginner mistake: only coalescing one neighbor or skipping coalescing on free, leaving contiguous free memory fragmented
    [Test("coalesces left and right neighboring free blocks on release")]
    public static void CoalescesBothNeighbors()
    {
        var heap = new HeapAllocator(96, 16, "first-fit");
        var a = heap.Malloc(32);
        var b = heap.Malloc(32);
        var c = heap.Malloc(32);

        heap.Free(a.BlockId!.Value);
        heap.Free(c.BlockId!.Value);
        Assert.Equal(2, heap.Stats().FreeBlockCount);

        heap.Free(b.BlockId!.Value);
        var st = heap.Stats();
        Assert.Equal(1, st.FreeBlockCount);
        Assert.Equal(96, st.LargestFreeBlock);
        Assert.Equal(0.0, st.ExternalFragmentationRatio, 1e-9);

        var full = heap.Malloc(96);
        Assert.Equal(new MallocResult(true, 4, 0, 96, 0), full);
    }

    [Test("chooses tighter gaps under best fit than first fit")]
    public static void ChoosesTighterGapsUnderBestFit()
    {
        var heap = new HeapAllocator(160, 16, "best-fit");
        var b1 = heap.Malloc(64);
        var p1 = heap.Malloc(16);
        var b2 = heap.Malloc(32);
        var p2 = heap.Malloc(48);

        heap.Free(b1.BlockId!.Value);
        heap.Free(b2.BlockId!.Value);

        var tiny = heap.Malloc(20);
        Assert.Equal(80, tiny.Offset!.Value);

        var medium = heap.Malloc(64);
        Assert.Equal(new MallocResult(true, 6, 0, 64, 0), medium);
        Assert.Equal(true, p1.Allocated && p2.Allocated);
    }

    [Test("rejects double release, invalid sizes, and unknown strategies")]
    public static void RejectsInvalidOperations()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => new HeapAllocator(100, 16, "first-fit"));
        Assert.Throws<ArgumentOutOfRangeException>(() => new HeapAllocator(64, 12, "first-fit"));
        Assert.Throws<ArgumentException>(() => new HeapAllocator(64, 16, "worst-fit"));

        var heap = new HeapAllocator(64, 16, "first-fit");
        Assert.Throws<ArgumentOutOfRangeException>(() => heap.Malloc(0));
        var blk = heap.Malloc(16);
        heap.Free(blk.BlockId!.Value);
        Assert.Throws<ArgumentException>(() => heap.Free(blk.BlockId!.Value));
    }
}
