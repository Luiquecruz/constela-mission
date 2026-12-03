export interface GenerationalGcConfig {
  edenCapacityBytes: number;
  promotionAge: number;
}

export interface MinorCollectResult {
  reclaimedCount: number;
  reclaimedBytes: number;
  promotedCount: number;
  promotedIds: string[];
  rememberedRootsScanned: number;
}

export interface MajorCollectResult {
  reclaimedCount: number;
  reclaimedBytes: number;
  liveCount: number;
  liveBytes: number;
}

export interface GenerationalStats {
  gen0Count: number;
  gen1Count: number;
  gen2Count: number;
  rememberedSetSize: number;
  minorCollections: number;
  majorCollections: number;
  totalPromotions: number;
}

export class GenerationalGc {
  constructor(_config: GenerationalGcConfig) {
    throw new Error('Not implemented');
  }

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

  minorCollect(): MinorCollectResult {
    throw new Error('Not implemented');
  }

  majorCollect(): MajorCollectResult {
    throw new Error('Not implemented');
  }

  stats(): GenerationalStats {
    throw new Error('Not implemented');
  }
}
