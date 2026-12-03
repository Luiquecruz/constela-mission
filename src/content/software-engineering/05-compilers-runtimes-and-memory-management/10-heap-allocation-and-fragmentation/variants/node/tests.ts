test('allocates aligned blocks and reports internal and external fragmentation', () => {
  const heap = new mod.HeapAllocator(128, 16, 'first-fit');
  const a = heap.malloc(19); // 32 aligned, 13 waste
  const b = heap.malloc(16); // 16 aligned, 0 waste
  const c = heap.malloc(48); // 48 aligned, 0 waste
  const d = heap.malloc(32); // 32 aligned, 0 waste -> full 128 bytes

  expect(a).toEqual({ allocated: true, blockId: 1, offset: 0, allocatedSize: 32, internalWaste: 13 });
  expect(d.offset).toBe(96);
  expect(heap.stats().externalFragmentationRatio).toBe(0);

  heap.free(a.blockId!);
  heap.free(c.blockId!); // free gaps: [0..32] and [48..96], total free = 80, largest = 48
  const st = heap.stats();
  expect(st.usedBytes).toBe(48);
  expect(st.freeBytes).toBe(80);
  expect(st.freeBlockCount).toBe(2);
  expect(st.largestFreeBlock).toBe(48);
  expect(st.internalFragmentationBytes).toBe(0);
  expect(st.externalFragmentationRatio).toBeCloseTo(1 - 48 / 80, 9);

  // Even with 80 free bytes, a 64-byte allocation fails due to external fragmentation.
  expect(heap.malloc(64)).toEqual({
    allocated: false,
    blockId: null,
    offset: null,
    allocatedSize: 0,
    internalWaste: 0,
  });
});

// beginner mistake: only coalescing one neighbor or skipping coalescing on free, leaving contiguous free memory fragmented
test('coalesces left and right neighboring free blocks on release', () => {
  const heap = new mod.HeapAllocator(96, 16, 'first-fit');
  const a = heap.malloc(32);
  const b = heap.malloc(32);
  const c = heap.malloc(32);

  heap.free(a.blockId!);
  heap.free(c.blockId!);
  expect(heap.stats().freeBlockCount).toBe(2);

  // Freeing 'b' in the middle bridges [0..32] and [64..96] into a single [0..96] hole.
  heap.free(b.blockId!);
  const st = heap.stats();
  expect(st.freeBlockCount).toBe(1);
  expect(st.largestFreeBlock).toBe(96);
  expect(st.externalFragmentationRatio).toBe(0);

  const full = heap.malloc(96);
  expect(full).toEqual({ allocated: true, blockId: 4, offset: 0, allocatedSize: 96, internalWaste: 0 });
});

test('chooses tighter gaps under best fit than first fit', () => {
  const heap = new mod.HeapAllocator(160, 16, 'best-fit');
  const b1 = heap.malloc(64); // [0..64]
  const p1 = heap.malloc(16); // [64..80]
  const b2 = heap.malloc(32); // [80..112]
  const p2 = heap.malloc(48); // [112..160]

  heap.free(b1.blockId!); // free hole 64 @ 0
  heap.free(b2.blockId!); // free hole 32 @ 80

  const tiny = heap.malloc(20); // 32 aligned -> best-fit picks hole @ 80, preserving 64 @ 0
  expect(tiny.offset).toBe(80);

  const medium = heap.malloc(64);
  expect(medium).toEqual({ allocated: true, blockId: 6, offset: 0, allocatedSize: 64, internalWaste: 0 });
  expect(p1.allocated && p2.allocated).toBe(true);
});

test('rejects double release, invalid sizes, and unknown strategies', () => {
  expect(() => new mod.HeapAllocator(100, 16, 'first-fit')).toThrow();
  expect(() => new mod.HeapAllocator(64, 12, 'first-fit')).toThrow();
  expect(() => new mod.HeapAllocator(64, 16, 'worst-fit' as never)).toThrow();

  const heap = new mod.HeapAllocator(64, 16, 'first-fit');
  expect(() => heap.malloc(0)).toThrow();
  const blk = heap.malloc(16);
  heap.free(blk.blockId!);
  expect(() => heap.free(blk.blockId!)).toThrow();
});
