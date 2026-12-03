Implement `HeapAllocator` in TypeScript simulating aligned dynamic allocation, placement policies, and bidirectional free-block coalescing:

- **`constructor(totalBytes: number, alignmentBytes = 8, strategy: 'first-fit' | 'best-fit' = 'first-fit')`**:
  - Validate power-of-two `alignmentBytes` (`8..64`), integer `totalBytes` divisible by `alignmentBytes` (`alignmentBytes..100,000,000`), and `strategy` in `{'first-fit', 'best-fit'}`.
  - Start with one contiguous free block `{ offset: 0, size: totalBytes }`.
- **`malloc(requestedBytes: number): MallocResult`**:
  - Validate integer `requestedBytes >= 1`. Compute `allocatedSize = Math.ceil(requestedBytes / alignmentBytes) * alignmentBytes` and `internalWaste = allocatedSize - requestedBytes`.
  - Select a free block of `size >= allocatedSize`: lowest `offset` under `'first-fit'`, smallest `size` (tie-break lowest `offset`) under `'best-fit'`.
  - If no free block fits, return `{ allocated: false, blockId: null, offset: null, allocatedSize: 0, internalWaste: 0 }`.
  - Otherwise split or remove the chosen free block, assign incrementing `blockId` (`1, 2, ...`), and return `{ allocated: true, blockId, offset, allocatedSize, internalWaste }`.
- **`free(blockId: number): void`**:
  - Reject unknown or already-freed `blockId` values.
  - Reinsert the freed interval sorted by `offset` and **coalesce** with adjacent left and/or right free blocks when boundaries touch (`a.offset + a.size === b.offset`).
- **`stats(): HeapStats`**:
  - Return `{ totalBytes, usedBytes, freeBytes, liveBlocks, freeBlockCount, largestFreeBlock, internalFragmentationBytes, externalFragmentationRatio }` where `externalFragmentationRatio = freeBytes === 0 ? 0 : 1 - largestFreeBlock / freeBytes`.
