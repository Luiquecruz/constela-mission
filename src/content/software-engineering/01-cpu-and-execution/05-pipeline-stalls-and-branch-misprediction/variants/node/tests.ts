test('predicts static always-taken and always-not-taken streams', () => {
  const taken = mod.simulateBranchPredictor([true, false, true, true], 'always-taken', 3);
  expect(taken).toEqual({ totalBranches: 4, mispredictions: 1, penaltyCycles: 3, accuracy: 0.75 });

  const notTaken = mod.simulateBranchPredictor([true, false, true, true], 'always-not-taken', 3);
  expect(notTaken).toEqual({ totalBranches: 4, mispredictions: 3, penaltyCycles: 9, accuracy: 0.25 });
});

test('warms up a two-bit predictor on a repeating taken loop', () => {
  const result = mod.simulateBranchPredictor([true, true, true, true], 'two-bit', 4);
  expect(result.totalBranches).toBe(4);
  expect(result.mispredictions).toBe(1);
  expect(result.penaltyCycles).toBe(4);
  expect(result.accuracy).toBeCloseTo(0.75, 9);
});

// beginner mistake: flipping a dynamic predictor after one contrary outcome instead of using 2-bit hysteresis
test('absorbs a single loop exit without flipping the next prediction', () => {
  const result = mod.simulateBranchPredictor([true, true, true, false, true, true], 'two-bit', 3);
  expect(result.totalBranches).toBe(6);
  expect(result.mispredictions).toBe(2);
  expect(result.penaltyCycles).toBe(6);
  expect(result.accuracy).toBeCloseTo(4 / 6, 9);
});

test('computes total flush penalty cycles and accuracy', () => {
  const empty = mod.simulateBranchPredictor([], 'two-bit', 5);
  expect(empty).toEqual({ totalBranches: 0, mispredictions: 0, penaltyCycles: 0, accuracy: 1 });

  const alternating = mod.simulateBranchPredictor([true, false, true, false], 'two-bit', 6);
  expect(alternating).toEqual({ totalBranches: 4, mispredictions: 4, penaltyCycles: 24, accuracy: 0 });
});

test('rejects invalid predictor modes and negative penalties', () => {
  expect(() => mod.simulateBranchPredictor([true], 'one-bit', 3)).toThrow();
  expect(() => mod.simulateBranchPredictor([true], 'two-bit', -1)).toThrow();
  expect(() => mod.simulateBranchPredictor([true], 'two-bit', 1.5)).toThrow();
  expect(() => mod.simulateBranchPredictor(new Array(1) as boolean[], 'two-bit', 3)).toThrow();
});
