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

function isPowerOfTwo(value: number): boolean {
  if (!Number.isSafeInteger(value) || value < 1) {
    return false;
  }
  let current = value;
  while (current > 1) {
    if (current % 2 !== 0) {
      return false;
    }
    current /= 2;
  }
  return true;
}

function validateConfig(config: CacheConfig): number {
  if (!config || typeof config !== 'object') {
    throw new Error('config must be an object');
  }
  const { cacheSizeBytes, lineSizeBytes, ways } = config;
  if (!isPowerOfTwo(cacheSizeBytes) || !isPowerOfTwo(lineSizeBytes) || !isPowerOfTwo(ways)) {
    throw new Error('cacheSizeBytes, lineSizeBytes, and ways must be positive powers of two');
  }
  const setBytes = lineSizeBytes * ways;
  if (!Number.isSafeInteger(setBytes) || cacheSizeBytes < setBytes) {
    throw new Error('cacheSizeBytes must be at least lineSizeBytes * ways');
  }
  return cacheSizeBytes / setBytes;
}

export function decodeCacheAddress(address: number, config: CacheConfig): DecodedAddress {
  const setCount = validateConfig(config);
  if (!Number.isSafeInteger(address) || address < 0) {
    throw new Error('address must be a non-negative safe integer');
  }
  const lineIndex = Math.floor(address / config.lineSizeBytes);
  const offset = address % config.lineSizeBytes;
  const setIndex = lineIndex % setCount;
  const tag = Math.floor(lineIndex / setCount);
  return { tag, setIndex, offset, setCount };
}

export function detectSetConflicts(addresses: number[], config: CacheConfig): ConflictReport {
  validateConfig(config);
  if (!Array.isArray(addresses)) {
    throw new Error('addresses must be an array');
  }
  const sets = new Map<number, Set<number>>();
  for (let i = 0; i < addresses.length; i++) {
    if (!(i in addresses)) {
      throw new Error('addresses must not be sparse');
    }
    const { setIndex, tag } = decodeCacheAddress(addresses[i], config);
    let tags = sets.get(setIndex);
    if (!tags) {
      tags = new Set<number>();
      sets.set(setIndex, tags);
    }
    tags.add(tag);
  }

  let maxOccupancy = 0;
  const conflictingSets: number[] = [];
  for (const [setIndex, tags] of sets.entries()) {
    if (tags.size > maxOccupancy) {
      maxOccupancy = tags.size;
    }
    if (tags.size > config.ways) {
      conflictingSets.push(setIndex);
    }
  }
  conflictingSets.sort((a, b) => a - b);
  return { maxOccupancy, conflictingSets };
}
