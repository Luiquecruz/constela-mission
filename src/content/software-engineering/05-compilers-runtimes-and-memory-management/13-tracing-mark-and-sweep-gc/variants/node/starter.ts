export interface CollectResult {
  markedCount: number;
  sweptCount: number;
  reclaimedBytes: number;
  liveBytes: number;
  reclaimedIds: string[];
}

export class MarkSweepCollector {
  allocate(_id: string, _sizeBytes: number): void {
    throw new Error('Not implemented');
  }

  addRoot(_id: string): void {
    throw new Error('Not implemented');
  }

  removeRoot(_id: string): void {
    throw new Error('Not implemented');
  }

  addReference(_fromId: string, _toId: string): void {
    throw new Error('Not implemented');
  }

  removeReference(_fromId: string, _toId: string): void {
    throw new Error('Not implemented');
  }

  collect(): CollectResult {
    throw new Error('Not implemented');
  }

  liveIds(): string[] {
    throw new Error('Not implemented');
  }
}
