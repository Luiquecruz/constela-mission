Implement `HeapAllocator` in C# simulating aligned dynamic allocation, first-fit / best-fit placement, and bidirectional free-block coalescing:

- **Records**:
  - `MallocResult(bool Allocated, int? BlockId, int? Offset, int AllocatedSize, int InternalWaste)`
  - `HeapStats(int TotalBytes, int UsedBytes, int FreeBytes, int LiveBlocks, int FreeBlockCount, int LargestFreeBlock, int InternalFragmentationBytes, double ExternalFragmentationRatio)`
- **`HeapAllocator(int totalBytes, int alignmentBytes = 8, string strategy = "first-fit")`**:
  - Validate power-of-two `alignmentBytes` (`8..64`), `totalBytes` divisible by `alignmentBytes` (`alignmentBytes..100,000,000`), and `strategy` in `{"first-fit", "best-fit"}`.
- **`MallocResult Malloc(int requestedBytes)`**:
  - Reject `requestedBytes < 1`; align upward `allocatedSize = ((requestedBytes + alignmentBytes - 1) / alignmentBytes) * alignmentBytes`, `internalWaste = allocatedSize - requestedBytes`.
  - Return `new MallocResult(false, null, null, 0, 0)` if no free gap fits; otherwise split/consume block and issue sequential `BlockId` (`1, 2, ...`).
- **`void Free(int blockId)`**:
  - Reject unknown or double-freed `blockId`, reinsert sorted by offset, and merge touching left and right neighbors.
- **`HeapStats Stats()`**:
  - Return live usage/waste telemetry (`ExternalFragmentationRatio = freeBytes == 0 ? 0.0 : 1.0 - (double)largestFreeBlock / freeBytes`).
