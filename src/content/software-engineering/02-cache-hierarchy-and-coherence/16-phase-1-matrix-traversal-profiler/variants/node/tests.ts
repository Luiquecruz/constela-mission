test('achieves high spatial hit rate on row-major matrix traversal', () => {
  const report = mod.profileMatrixTraversal(
    { rows: 4, cols: 16, elementBytes: 8 },
    { cacheSizeBytes: 512, lineSizeBytes: 64, ways: 2, l1HitNs: 1, ramLatencyNs: 100 },
  );
  expect(report.rowMajor.accesses).toBe(64);
  expect(report.rowMajor.misses).toBe(8);
  expect(report.rowMajor.hits).toBe(56);
  expect(report.rowMajor.hitRate).toBeCloseTo(0.875, 9);
});

test('suffers elevated cache misses on column-major strided traversal', () => {
  const report = mod.profileMatrixTraversal(
    { rows: 4, cols: 16, elementBytes: 8 },
    { cacheSizeBytes: 256, lineSizeBytes: 64, ways: 1, l1HitNs: 1, ramLatencyNs: 100 },
  );
  expect(report.rowMajor.misses).toBe(8);
  expect(report.colMajor.misses).toBe(64);
  expect(report.colMajor.hits).toBe(0);
});

// beginner mistake: computing row-major addresses with r * rows + c instead of r * cols + c on rectangular matrices
test('computes row-major byte offsets using column count instead of row count', () => {
  const report = mod.profileMatrixTraversal(
    { rows: 2, cols: 16, elementBytes: 8 },
    { cacheSizeBytes: 128, lineSizeBytes: 64, ways: 1, l1HitNs: 1, ramLatencyNs: 100 },
  );
  expect(report.rowMajor.misses).toBe(4);
  expect(report.rowMajor.hits).toBe(28);
  expect(report.colMajor.misses).toBe(32);
  expect(report.colMajor.hits).toBe(0);
});

test('calculates latency totals and speedup ratio consistently with access time', () => {
  const report = mod.profileMatrixTraversal(
    { rows: 2, cols: 16, elementBytes: 8 },
    { cacheSizeBytes: 128, lineSizeBytes: 64, ways: 1, l1HitNs: 1, ramLatencyNs: 100 },
  );
  expect(report.rowMajor.totalLatencyNs).toBeCloseTo(432, 9);
  expect(report.rowMajor.amatNs).toBeCloseTo(13.5, 9);
  expect(report.colMajor.totalLatencyNs).toBeCloseTo(3232, 9);
  expect(report.colMajor.amatNs).toBeCloseTo(101, 9);
  expect(report.speedupRatio).toBeCloseTo(3232 / 432, 9);
});

test('rejects invalid matrix dimensions and cache geometry', () => {
  const validCache = { cacheSizeBytes: 512, lineSizeBytes: 64, ways: 2, l1HitNs: 1, ramLatencyNs: 100 };
  expect(() => mod.profileMatrixTraversal({ rows: 0, cols: 8, elementBytes: 8 }, validCache)).toThrow();
  expect(() => mod.profileMatrixTraversal({ rows: 500, cols: 300, elementBytes: 4 }, validCache)).toThrow();
  expect(() =>
    mod.profileMatrixTraversal(
      { rows: 4, cols: 4, elementBytes: 8 },
      { cacheSizeBytes: 384, lineSizeBytes: 64, ways: 2, l1HitNs: 1, ramLatencyNs: 100 },
    ),
  ).toThrow();
  expect(() =>
    mod.profileMatrixTraversal(
      { rows: 4, cols: 4, elementBytes: 8 },
      { cacheSizeBytes: 512, lineSizeBytes: 64, ways: 2, l1HitNs: -1, ramLatencyNs: 100 },
    ),
  ).toThrow();
});
