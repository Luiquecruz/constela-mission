export interface CacheConfig {
  cacheSizeBytes: number;
  lineSizeBytes: number;
  ways: number;
}

export interface DecodedAddress {
  tag: number;
  setIndex: number;
  offset: number;
  setCount: number;
}

export interface ConflictReport {
  maxOccupancy: number;
  conflictingSets: number[];
}

export function decodeCacheAddress(address: number, config: CacheConfig): DecodedAddress {
  // TODO: validate inputs/geometry and partition address into offset, setIndex, and tag
  void address;
  void config;
  return { tag: 0, setIndex: 0, offset: 0, setCount: 1 };
}

export function detectSetConflicts(addresses: number[], config: CacheConfig): ConflictReport {
  // TODO: group distinct tags per setIndex and find sets exceeding config.ways
  void addresses;
  void config;
  return { maxOccupancy: 0, conflictingSets: [] };
}
