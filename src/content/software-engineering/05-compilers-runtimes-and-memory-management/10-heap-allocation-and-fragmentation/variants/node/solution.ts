export type AllocationStrategy = 'first-fit' | 'best-fit';

export interface MallocResult {
  allocated: boolean;
  blockId: number | null;
  offset: number | null;
  allocatedSize: number;
  internalWaste: number;
}

export interface HeapStats {
  totalBytes: number;
  usedBytes: number;
  freeBytes: number;
  liveBlocks: number;
  freeBlockCount: number;
  largestFreeBlock: number;
  internalFragmentationBytes: number;
  externalFragmentationRatio: number;
}

interface FreeInterval {
  offset: number;
  size: number;
}

interface LiveBlock {
  offset: number;
  allocatedSize: number;
  internalWaste: number;
}

export class HeapAllocator {
  private readonly totalBytes: number;
  private readonly alignmentBytes: number;
  private readonly strategy: AllocationStrategy;
  private readonly freeList: FreeInterval[] = [];
  private readonly live = new Map<number, LiveBlock>();
  private nextId = 1;
  private usedBytes = 0;
  private internalWasteTotal = 0;

  constructor(
    totalBytes: number,
    alignmentBytes = 8,
    strategy: AllocationStrategy = 'first-fit',
  ) {
    if (
      !Number.isSafeInteger(alignmentBytes) ||
      alignmentBytes < 8 ||
      alignmentBytes > 64 ||
      (alignmentBytes & (alignmentBytes - 1)) !== 0
    ) {
      throw new Error('alignmentBytes must be a power of two between 8 and 64');
    }
    if (
      !Number.isSafeInteger(totalBytes) ||
      totalBytes < alignmentBytes ||
      totalBytes > 100_000_000 ||
      totalBytes % alignmentBytes !== 0
    ) {
      throw new Error('totalBytes must be an integer divisible by alignmentBytes');
    }
    if (strategy !== 'first-fit' && strategy !== 'best-fit') {
      throw new Error('strategy must be first-fit or best-fit');
    }

    this.totalBytes = totalBytes;
    this.alignmentBytes = alignmentBytes;
    this.strategy = strategy;
    this.freeList.push({ offset: 0, size: totalBytes });
  }

  malloc(requestedBytes: number): MallocResult {
    if (!Number.isSafeInteger(requestedBytes) || requestedBytes < 1 || requestedBytes > 100_000_000) {
      throw new Error('requestedBytes must be an integer >= 1');
    }

    const allocatedSize =
      Math.ceil(requestedBytes / this.alignmentBytes) * this.alignmentBytes;
    const internalWaste = allocatedSize - requestedBytes;

    let chosenIdx = -1;
    if (this.strategy === 'first-fit') {
      for (let i = 0; i < this.freeList.length; i++) {
        if (this.freeList[i].size >= allocatedSize) {
          chosenIdx = i;
          break;
        }
      }
    } else {
      let bestSize = Infinity;
      for (let i = 0; i < this.freeList.length; i++) {
        const block = this.freeList[i];
        if (block.size >= allocatedSize && block.size < bestSize) {
          bestSize = block.size;
          chosenIdx = i;
        }
      }
    }

    if (chosenIdx === -1) {
      return {
        allocated: false,
        blockId: null,
        offset: null,
        allocatedSize: 0,
        internalWaste: 0,
      };
    }

    const target = this.freeList[chosenIdx];
    const allocOffset = target.offset;
    if (target.size > allocatedSize) {
      target.offset += allocatedSize;
      target.size -= allocatedSize;
    } else {
      this.freeList.splice(chosenIdx, 1);
    }

    const blockId = this.nextId++;
    this.live.set(blockId, { offset: allocOffset, allocatedSize, internalWaste });
    this.usedBytes += allocatedSize;
    this.internalWasteTotal += internalWaste;

    return {
      allocated: true,
      blockId,
      offset: allocOffset,
      allocatedSize,
      internalWaste,
    };
  }

  free(blockId: number): void {
    if (!Number.isSafeInteger(blockId) || !this.live.has(blockId)) {
      throw new Error('unknown or already-freed blockId');
    }
    const block = this.live.get(blockId)!;
    this.live.delete(blockId);
    this.usedBytes -= block.allocatedSize;
    this.internalWasteTotal -= block.internalWaste;

    let insertIdx = 0;
    while (insertIdx < this.freeList.length && this.freeList[insertIdx].offset < block.offset) {
      insertIdx++;
    }
    this.freeList.splice(insertIdx, 0, { offset: block.offset, size: block.allocatedSize });

    if (insertIdx + 1 < this.freeList.length) {
      const curr = this.freeList[insertIdx];
      const next = this.freeList[insertIdx + 1];
      if (curr.offset + curr.size === next.offset) {
        curr.size += next.size;
        this.freeList.splice(insertIdx + 1, 1);
      }
    }
    if (insertIdx - 1 >= 0) {
      const prev = this.freeList[insertIdx - 1];
      const curr = this.freeList[insertIdx];
      if (prev.offset + prev.size === curr.offset) {
        prev.size += curr.size;
        this.freeList.splice(insertIdx, 1);
      }
    }
  }

  stats(): HeapStats {
    const freeBytes = this.totalBytes - this.usedBytes;
    let largestFreeBlock = 0;
    for (const f of this.freeList) {
      if (f.size > largestFreeBlock) {
        largestFreeBlock = f.size;
      }
    }
    return {
      totalBytes: this.totalBytes,
      usedBytes: this.usedBytes,
      freeBytes,
      liveBlocks: this.live.size,
      freeBlockCount: this.freeList.length,
      largestFreeBlock,
      internalFragmentationBytes: this.internalWasteTotal,
      externalFragmentationRatio: freeBytes === 0 ? 0 : 1 - largestFreeBlock / freeBytes,
    };
  }
}
