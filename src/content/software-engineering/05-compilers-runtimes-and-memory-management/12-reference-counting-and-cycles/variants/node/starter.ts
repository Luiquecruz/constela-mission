export interface RefCountStats {
  liveCount: number;
  reclaimedCount: number;
  liveBytes: number;
  leakedCycleIds: string[];
  leakedBytes: number;
}

export class RefCountHeap {
  allocate(_id: string, _sizeBytes: number): void {
    throw new Error('Not implemented');
  }

  addEdge(_fromId: string, _toId: string): void {
    throw new Error('Not implemented');
  }

  removeEdge(_fromId: string, _toId: string): number {
    throw new Error('Not implemented');
  }

  releaseRoot(_id: string): number {
    throw new Error('Not implemented');
  }

  detectLeakedCycles(): string[] {
    throw new Error('Not implemented');
  }

  stats(): RefCountStats {
    throw new Error('Not implemented');
  }
}
