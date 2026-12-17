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

export class HeapAllocator {
  constructor(
    _totalBytes: number,
    _alignmentBytes = 8,
    _strategy: AllocationStrategy = 'first-fit',
  ) {
    throw new Error('Not implemented');
  }

  malloc(_requestedBytes: number): MallocResult {
    throw new Error('Not implemented');
  }

  free(_blockId: number): void {
    throw new Error('Not implemented');
  }

  stats(): HeapStats {
    throw new Error('Not implemented');
  }
}
