export interface BucketDistribution {
  bucketCounts: number[];
  maxBucketLoad: number;
  emptyBuckets: number;
  collisionCount: number;
}

const MAX_BUCKETS = 100_000;
const encoder = new TextEncoder();

export function fnv1a32(text: string): number {
  if (typeof text !== 'string') {
    throw new Error('text must be a string');
  }
  let hash = 0x811c9dc5;
  const bytes = encoder.encode(text);
  for (let i = 0; i < bytes.length; i++) {
    hash ^= bytes[i];
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

export function avalancheMix32(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0 || value > 0xffffffff) {
    throw new Error('value must be an unsigned 32-bit integer');
  }
  let h = value >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

export function measureBucketDistribution(
  keys: string[],
  bucketCount: number,
  useAvalanche = true,
): BucketDistribution {
  if (!Array.isArray(keys)) {
    throw new Error('keys must be an array');
  }
  if (!Number.isSafeInteger(bucketCount) || bucketCount < 1 || bucketCount > MAX_BUCKETS) {
    throw new Error('bucketCount must be an integer between 1 and 100,000');
  }
  if (typeof useAvalanche !== 'boolean') {
    throw new Error('useAvalanche must be a boolean');
  }

  const bucketCounts = new Array<number>(bucketCount).fill(0);
  for (let i = 0; i < keys.length; i++) {
    if (!(i in keys) || typeof keys[i] !== 'string') {
      throw new Error('keys must be a dense array of strings');
    }
    const base = fnv1a32(keys[i]);
    const mixed = useAvalanche ? avalancheMix32(base) : base;
    bucketCounts[mixed % bucketCount]++;
  }

  let maxBucketLoad = 0;
  let emptyBuckets = 0;
  let collisionCount = 0;
  for (let i = 0; i < bucketCount; i++) {
    const count = bucketCounts[i];
    if (count > maxBucketLoad) {
      maxBucketLoad = count;
    }
    if (count === 0) {
      emptyBuckets++;
    } else if (count > 1) {
      collisionCount += count - 1;
    }
  }

  return {
    bucketCounts,
    maxBucketLoad,
    emptyBuckets,
    collisionCount,
  };
}
