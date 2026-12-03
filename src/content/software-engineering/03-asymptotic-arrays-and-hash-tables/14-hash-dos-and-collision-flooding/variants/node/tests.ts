test('detects quadratic collision flooding on unseeded anagram keys', () => {
  const anagrams = ['abc', 'acb', 'bac', 'bca', 'cab', 'cba'];
  expect(mod.simulateHashFlood(anagrams, { bucketCount: 16, seed: null, maxBucketThreshold: 2 })).toEqual({
    totalComparisons: 15,
    maxBucketDepth: 6,
    degradedBuckets: 1,
    quadraticRisk: true,
  });
});

// beginner mistake: checking seed truthiness instead of null, letting seed 0 fall back to unseeded hashing
test('disperses crafted anagrams even when random seed equals zero', () => {
  expect(mod.seededHash32('hello', 0)).toBe(2290972270);
  expect(mod.seededHash32('hello', 42)).toBe(3982269189);

  const anagrams = ['abc', 'acb', 'bac', 'bca', 'cab', 'cba'];
  expect(mod.simulateHashFlood(anagrams, { bucketCount: 16, seed: 0, maxBucketThreshold: 2 })).toEqual({
    totalComparisons: 0,
    maxBucketDepth: 1,
    degradedBuckets: 0,
    quadraticRisk: false,
  });
});

test('deduplicates repeated identical keys without inflating bucket chains', () => {
  const summary = mod.simulateHashFlood(['abc', 'acb', 'abc', 'abc'], {
    bucketCount: 16,
    seed: null,
    maxBucketThreshold: 2,
  });
  expect(summary).toEqual({
    totalComparisons: 3,
    maxBucketDepth: 2,
    degradedBuckets: 0,
    quadraticRisk: false,
  });
});

test('rejects invalid seeds, thresholds, bucket counts, and sparse inputs', () => {
  expect(() => mod.seededHash32('k', -1)).toThrow();
  expect(() => mod.seededHash32('k', 0x1_0000_0000)).toThrow();
  expect(() =>
    mod.simulateHashFlood(['a'], { bucketCount: 0, seed: 1, maxBucketThreshold: 2 }),
  ).toThrow();
  expect(() =>
    mod.simulateHashFlood(['a'], { bucketCount: 4, seed: 1, maxBucketThreshold: 0 }),
  ).toThrow();
  expect(() =>
    mod.simulateHashFlood(new Array(1) as string[], { bucketCount: 4, seed: null, maxBucketThreshold: 2 }),
  ).toThrow();
});
