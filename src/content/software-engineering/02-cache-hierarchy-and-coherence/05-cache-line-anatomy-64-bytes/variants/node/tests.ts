test('maps byte addresses to cache line indices', () => {
  expect(mod.cacheLineIndex(0)).toBe(0);
  expect(mod.cacheLineIndex(63)).toBe(0);
  expect(mod.cacheLineIndex(64)).toBe(1);
  expect(mod.cacheLineIndex(192)).toBe(3);
  expect(mod.cacheLineIndex(256, 128)).toBe(2);
});

test('coalesces sequential accesses within the same cache line', () => {
  const result = mod.countLineTransfers([0, 4, 8, 60, 64, 68]);
  expect(result).toEqual({ totalAccesses: 6, lineTransfers: 2, coalescedHits: 4 });
  expect(mod.countLineTransfers([])).toEqual({ totalAccesses: 0, lineTransfers: 0, coalescedHits: 0 });
});

test('counts a new line transfer on strided jumps across boundaries', () => {
  const result = mod.countLineTransfers([0, 64, 128, 0]);
  expect(result).toEqual({ totalAccesses: 4, lineTransfers: 4, coalescedHits: 0 });
});

// beginner mistake: checking only start alignment instead of testing whether start + length - 1 crosses a boundary
test('detects when an unaligned object straddles two cache lines', () => {
  expect(mod.measureSpanLines(60, 8)).toBe(2);
  expect(mod.measureSpanLines(48, 16)).toBe(1);
  expect(mod.measureSpanLines(64, 0)).toBe(0);
});

test('rejects invalid line sizes and negative addresses', () => {
  expect(() => mod.cacheLineIndex(-1)).toThrow();
  expect(() => mod.cacheLineIndex(64, 48)).toThrow();
  expect(() => mod.measureSpanLines(10, -4)).toThrow();
  expect(() => mod.countLineTransfers(new Array(1) as number[])).toThrow();
});
