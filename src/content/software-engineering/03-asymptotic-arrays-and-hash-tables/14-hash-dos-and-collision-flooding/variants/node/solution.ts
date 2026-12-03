export interface HashFloodConfig {
  bucketCount: number;
  seed: number | null;
  maxBucketThreshold: number;
}

export interface HashFloodSummary {
  totalComparisons: number;
  maxBucketDepth: number;
  degradedBuckets: number;
  quadraticRisk: boolean;
}

const MAX_BUCKETS = 100_000;
const encoder = new TextEncoder();

function assertUint32(seed: number): number {
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new Error('seed must be an unsigned 32-bit integer');
  }
  return seed >>> 0;
}

function unseededByteSum(key: string): number {
  const bytes = encoder.encode(key);
  let sum = 0;
  for (let i = 0; i < bytes.length; i++) {
    sum += bytes[i];
  }
  return sum;
}

export function seededHash32(key: string, seed: number): number {
  if (typeof key !== 'string') {
    throw new Error('key must be a string');
  }
  let h = (0x811c9dc5 ^ assertUint32(seed)) >>> 0;
  const bytes = encoder.encode(key);
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i];
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

export function simulateHashFlood(keys: string[], config: HashFloodConfig): HashFloodSummary {
  if (!Array.isArray(keys)) {
    throw new Error('keys must be an array');
  }
  if (!config || typeof config !== 'object') {
    throw new Error('config must be an object');
  }

  const { bucketCount, seed, maxBucketThreshold } = config;
  if (!Number.isSafeInteger(bucketCount) || bucketCount < 1 || bucketCount > MAX_BUCKETS) {
    throw new Error('bucketCount must be an integer between 1 and 100,000');
  }
  if (!Number.isSafeInteger(maxBucketThreshold) || maxBucketThreshold < 1) {
    throw new Error('maxBucketThreshold must be a positive safe integer');
  }
  const normalizedSeed = seed === null ? null : assertUint32(seed);

  const buckets = new Map<number, string[]>();
  let totalComparisons = 0;

  for (let i = 0; i < keys.length; i++) {
    if (!(i in keys) || typeof keys[i] !== 'string') {
      throw new Error('keys must be a dense array of strings');
    }
    const key = keys[i];
    const hash = normalizedSeed === null ? unseededByteSum(key) : seededHash32(key, normalizedSeed);
    const bucketIndex = hash % bucketCount;

    let chain = buckets.get(bucketIndex);
    if (!chain) {
      buckets.set(bucketIndex, [key]);
      continue;
    }

    let foundAt = -1;
    for (let j = 0; j < chain.length; j++) {
      if (chain[j] === key) {
        foundAt = j;
        break;
      }
    }

    if (foundAt >= 0) {
      totalComparisons += foundAt + 1;
    } else {
      totalComparisons += chain.length;
      chain.push(key);
    }
  }

  let maxBucketDepth = 0;
  let degradedBuckets = 0;
  for (const chain of buckets.values()) {
    if (chain.length > maxBucketDepth) {
      maxBucketDepth = chain.length;
    }
    if (chain.length > maxBucketThreshold) {
      degradedBuckets++;
    }
  }

  return {
    totalComparisons,
    maxBucketDepth,
    degradedBuckets,
    quadraticRisk: degradedBuckets > 0,
  };
}
