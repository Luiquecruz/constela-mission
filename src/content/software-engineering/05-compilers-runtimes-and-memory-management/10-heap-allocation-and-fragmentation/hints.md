Keep `freeList` strictly sorted by `offset` ascending so after inserting a freed block at index `i`, coalescing only needs to merge with `i + 1` (if touching right) and then with `i - 1` (if touching left).

---

Track `internalWaste = allocatedSize - requestedBytes` per live `blockId` so `internalFragmentationBytes` decreases automatically when blocks are freed.

---

When `freeBytes === 0`, return `externalFragmentationRatio = 0` to avoid division by zero.
