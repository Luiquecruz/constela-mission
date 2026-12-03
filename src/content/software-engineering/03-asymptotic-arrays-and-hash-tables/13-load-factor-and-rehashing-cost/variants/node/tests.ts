// beginner mistake: treating duplicate key updates as new entries that grow size and trigger extra rehashes
test('ignores duplicate key updates when tracking load factor and rehashes', () => {
  const result = mod.simulateRehashing(
    ['a', 'b', 'c', 'a', 'b', 'c', 'd', 'e'],
    { initialCapacity: 4, maxLoadFactor: 0.75, growthFactor: 2 },
  );

  expect(result.uniqueKeys).toBe(5);
  expect(result.finalCapacity).toBe(8);
  expect(result.finalLoadFactor).toBeCloseTo(0.625, 9);
  expect(result.rehashCount).toBe(1);
  expect(result.totalRehashedEntries).toBe(3);
  expect(result.maxSingleRehashEntries).toBe(3);
});

test('handles cascading growth thresholds and empty key lists', () => {
  expect(
    mod.simulateRehashing([], { initialCapacity: 4, maxLoadFactor: 0.75 }),
  ).toEqual({
    uniqueKeys: 0,
    finalCapacity: 4,
    finalLoadFactor: 0,
    rehashCount: 0,
    totalRehashedEntries: 0,
    maxSingleRehashEntries: 0,
  });

  const lowLoad = mod.simulateRehashing(['k1', 'k2', 'k3'], {
    initialCapacity: 1,
    maxLoadFactor: 0.5,
    growthFactor: 2,
  });
  expect(lowLoad.uniqueKeys).toBe(3);
  expect(lowLoad.finalCapacity).toBe(8);
  expect(lowLoad.rehashCount).toBe(3);
  expect(lowLoad.totalRehashedEntries).toBe(3);
});

test('computes analytical expected probes across load factors', () => {
  const half = mod.estimateExpectedProbes(0.5);
  expect(half.chainingAvg).toBeCloseTo(1.25, 9);
  expect(half.linearProbingHitAvg).toBeCloseTo(1.5, 9);
  expect(half.linearProbingMissAvg).toBeCloseTo(2.5, 9);

  const high = mod.estimateExpectedProbes(0.8);
  expect(high.chainingAvg).toBeCloseTo(1.4, 9);
  expect(high.linearProbingHitAvg).toBeCloseTo(3.0, 9);
  expect(high.linearProbingMissAvg).toBeCloseTo(13.0, 9);
});

test('rejects invalid capacities, load bounds, and sparse key arrays', () => {
  expect(() =>
    mod.simulateRehashing(['a'], { initialCapacity: 0, maxLoadFactor: 0.75 }),
  ).toThrow();
  expect(() =>
    mod.simulateRehashing(['a'], { initialCapacity: 4, maxLoadFactor: 1.5 }),
  ).toThrow();
  expect(() =>
    mod.simulateRehashing(new Array(1) as string[], { initialCapacity: 4, maxLoadFactor: 0.75 }),
  ).toThrow();
  expect(() => mod.estimateExpectedProbes(1)).toThrow();
  expect(() => mod.estimateExpectedProbes(-0.1)).toThrow();
});
