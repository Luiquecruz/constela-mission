// beginner mistake: using signed 32-bit arithmetic or signed right shift producing negative hash values
test('produces unsigned 32 bit utf8 fnv1a and avalanche hashes', () => {
  expect(mod.fnv1a32('')).toBe(2166136261);
  expect(mod.fnv1a32('hello')).toBe(1335831723);
  expect(mod.fnv1a32('café')).toBe(2821410889);
  expect(mod.avalancheMix32(0)).toBe(0);
  expect(mod.avalancheMix32(1)).toBe(1364076727);
  expect(mod.avalancheMix32(mod.fnv1a32('hello'))).toBe(2290972270);
});

test('measures bucket load, empty buckets, and collision totals deterministically', () => {
  const keys = ['k0', 'k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'k7'];
  const dist = mod.measureBucketDistribution(keys, 4, true);
  expect(dist.bucketCounts.reduce((a, b) => a + b, 0)).toBe(keys.length);
  expect(dist.bucketCounts.every((c) => c >= 0)).toBe(true);
  expect(dist.collisionCount).toBe(
    dist.bucketCounts.reduce((acc, c) => acc + Math.max(0, c - 1), 0),
  );
  expect(dist.emptyBuckets).toBe(dist.bucketCounts.filter((c) => c === 0).length);
  expect(dist.maxBucketLoad).toBe(Math.max(...dist.bucketCounts));
});

test('shows zero collisions for empty key sets across buckets', () => {
  expect(mod.measureBucketDistribution([], 4, true)).toEqual({
    bucketCounts: [0, 0, 0, 0],
    maxBucketLoad: 0,
    emptyBuckets: 4,
    collisionCount: 0,
  });
});

test('rejects invalid inputs, negative values, and out of range bucket counts', () => {
  expect(() => mod.fnv1a32(42 as unknown as string)).toThrow();
  expect(() => mod.avalancheMix32(-1)).toThrow();
  expect(() => mod.avalancheMix32(0x1_0000_0000)).toThrow();
  expect(() => mod.measureBucketDistribution(['a'], 0)).toThrow();
  expect(() => mod.measureBucketDistribution(new Array(1) as string[], 4)).toThrow();
});
