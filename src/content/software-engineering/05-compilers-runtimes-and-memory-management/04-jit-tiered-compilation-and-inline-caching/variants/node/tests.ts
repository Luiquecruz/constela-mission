const baseConfig = {
  baselineThreshold: 2,
  optimizeThreshold: 4,
  maxPolymorphicShapes: 3,
  interpreterCostNs: 50,
  baselineCostNs: 15,
  optimizedCostNs: 3,
  icHitPenaltyNs: 1,
  polyPenaltyNs: 6,
  megaPenaltyNs: 25,
  deoptPenaltyNs: 100,
};

test('promotes stable hot loops through baseline and optimizing tiers with monomorphic caching', () => {
  const events = Array.from({ length: 6 }, () => ({ shape: 'Point2D', isNumericType: true }));
  const res = mod.simulateJitAndIc(baseConfig, events);

  // Calls 1-2: interpreter (100), Calls 3-4: baseline (30), Calls 5-6: optimized (6) -> tierCost = 136
  // IC: Call 1 miss (25), Calls 2-6 mono hit (5) -> icCost = 30
  expect(res).toEqual({
    finalTier: 'optimized',
    icState: 'monomorphic',
    uniqueShapeCount: 1,
    totalCalls: 6,
    baselineCompiles: 1,
    optimizedCompiles: 1,
    deoptCount: 0,
    totalCostNs: 166,
  });
});

test('deoptimizes back to interpreter when runtime value types change', () => {
  const events = [
    { shape: 'Order', isNumericType: true },
    { shape: 'Order', isNumericType: true },
    { shape: 'Order', isNumericType: true },
    { shape: 'Order', isNumericType: true },
    { shape: 'Order', isNumericType: false },
    { shape: 'Order', isNumericType: false },
  ];
  const res = mod.simulateJitAndIc(baseConfig, events);

  expect(res.deoptCount).toBe(1);
  expect(res.finalTier).toBe('interpreter');
  expect(res.totalCalls).toBe(6);
  // 50+50 + 15+15 + (100+50) + 50 = 330 tierCost; IC: 25 + 5*1 = 30 -> 360
  expect(res.totalCostNs).toBe(360);
});

// beginner mistake: keeping polymorphic state instead of degrading to megamorphic once unique shapes exceed the limit
test('degrades call sites from polymorphic to megamorphic past the shape limit', () => {
  const events = [
    { shape: 'S1', isNumericType: true },
    { shape: 'S2', isNumericType: true },
    { shape: 'S2', isNumericType: true },
    { shape: 'S3', isNumericType: true },
    { shape: 'S4', isNumericType: true },
    { shape: 'S1', isNumericType: true },
  ];
  const res = mod.simulateJitAndIc(baseConfig, events);

  expect(res.icState).toBe('megamorphic');
  expect(res.uniqueShapeCount).toBe(4);
  // IC costs: S1 miss(25), S2 miss(25), S2 poly(6), S3 miss(25), S4 miss(25), S1 mega(25) = 131
  // Tier costs: 50+50 + 15+15 + 3+3 = 136 -> total 267
  expect(res.totalCostNs).toBe(267);
});

test('rejects invalid tier thresholds, negative latencies, and empty shape names', () => {
  expect(() => mod.simulateJitAndIc({ ...baseConfig, baselineThreshold: 0 }, [])).toThrow();
  expect(() => mod.simulateJitAndIc({ ...baseConfig, optimizeThreshold: 2 }, [])).toThrow();
  expect(() => mod.simulateJitAndIc({ ...baseConfig, icHitPenaltyNs: -1 }, [])).toThrow();
  expect(() => mod.simulateJitAndIc(baseConfig, [{ shape: '   ', isNumericType: true }])).toThrow();
});
