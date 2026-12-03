// beginner mistake: omitting existing element copies during resize and charging only one write per append
test('accounts for geometric growth copies and amortized cost', () => {
  const result = mod.simulateAmortizedAppends(8, 1, 2);
  expect(result.finalSize).toBe(8);
  expect(result.finalCapacity).toBe(8);
  expect(result.totalWrites).toBe(15);
  expect(result.resizeCount).toBe(3);
  expect(result.maxSingleAppendCost).toBe(5);
  expect(result.amortizedCost).toBeCloseTo(1.875, 9);
});

test('computes accounting credit balance across resizing spikes', () => {
  const sufficient = mod.accountingBalance(16, 3, 1);
  expect(sufficient.minBalance).toBeCloseTo(0, 9);
  expect(sufficient.finalBalance).toBeCloseTo(17, 9);
  expect(sufficient.isSufficient).toBe(true);

  const insufficient = mod.accountingBalance(16, 2, 1);
  expect(insufficient.minBalance).toBeCloseTo(-6, 9);
  expect(insufficient.finalBalance).toBeCloseTo(1, 9);
  expect(insufficient.isSufficient).toBe(false);
});

test('handles empty appends and fractional growth factors', () => {
  expect(mod.simulateAmortizedAppends(0, 4, 2)).toEqual({
    finalSize: 0,
    finalCapacity: 4,
    totalWrites: 0,
    resizeCount: 0,
    maxSingleAppendCost: 0,
    amortizedCost: 0,
  });

  const fractional = mod.simulateAmortizedAppends(6, 2, 1.5);
  expect(fractional.finalCapacity).toBe(6);
  expect(fractional.totalWrites).toBe(15);
  expect(fractional.resizeCount).toBe(3);
  expect(fractional.amortizedCost).toBeCloseTo(2.5, 9);
});

test('rejects invalid counts, capacities, and non growing factors', () => {
  expect(() => mod.simulateAmortizedAppends(-1)).toThrow();
  expect(() => mod.simulateAmortizedAppends(5, 0)).toThrow();
  expect(() => mod.simulateAmortizedAppends(5, 1, 1)).toThrow();
  expect(() => mod.accountingBalance(5, -1)).toThrow();
});
