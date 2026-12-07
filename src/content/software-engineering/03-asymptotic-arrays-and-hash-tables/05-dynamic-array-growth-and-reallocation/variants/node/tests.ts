// beginner mistake: taking floor(capacity * growthFactor) without max(capacity + 1, ...), stalling capacity at 1
test('grows small initial capacities cleanly across fractional factors', () => {
  const [oneAndHalf, doubling] = mod.compareGrowthPolicies(10, 1, [1.5, 2]);
  expect(oneAndHalf.growthFactor).toBeCloseTo(1.5, 9);
  expect(oneAndHalf.finalCapacity).toBe(13);
  expect(oneAndHalf.totalCopiedElements).toBe(25);
  expect(oneAndHalf.resizeCount).toBe(6);
  expect(oneAndHalf.wastedSlots).toBe(3);
  expect(oneAndHalf.wastedRatio).toBeCloseTo(3 / 13, 9);

  expect(doubling.growthFactor).toBeCloseTo(2, 9);
  expect(doubling.finalCapacity).toBe(16);
  expect(doubling.totalCopiedElements).toBe(15);
  expect(doubling.resizeCount).toBe(4);
  expect(doubling.wastedSlots).toBe(6);
  expect(doubling.wastedRatio).toBeCloseTo(0.375, 9);
});

test('eliminates copies when preallocated capacity fits target size', () => {
  expect(mod.planPreallocatedGrowth(10, 10, 2)).toEqual({
    resizeCount: 0,
    totalCopiedElements: 0,
    finalCapacity: 10,
  });

  expect(mod.planPreallocatedGrowth(10, 4, 2)).toEqual({
    resizeCount: 2,
    totalCopiedElements: 12,
    finalCapacity: 16,
  });
});

test('handles zero target size without triggering any resize', () => {
  const [res] = mod.compareGrowthPolicies(0, 4, [2]);
  expect(res).toEqual({
    growthFactor: 2,
    finalCapacity: 4,
    totalCopiedElements: 0,
    resizeCount: 0,
    wastedSlots: 4,
    wastedRatio: 1,
  });
});

test('rejects empty policy lists, invalid counts, and non growing factors', () => {
  expect(() => mod.compareGrowthPolicies(10, 1, [])).toThrow();
  expect(() => mod.compareGrowthPolicies(-1, 1, [2])).toThrow();
  expect(() => mod.compareGrowthPolicies(10, 0, [2])).toThrow();
  expect(() => mod.compareGrowthPolicies(10, 1, [1])).toThrow();
  expect(() => mod.compareGrowthPolicies(10, 1, new Array(1) as number[])).toThrow();
  expect(() => mod.planPreallocatedGrowth(10, 0, 2)).toThrow();
});
