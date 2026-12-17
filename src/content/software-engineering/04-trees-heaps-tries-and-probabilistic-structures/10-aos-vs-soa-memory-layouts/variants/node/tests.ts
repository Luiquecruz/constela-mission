test('quantifies cache line reduction and speedup of structure of arrays', () => {
  const result = mod.compareAosVsSoa({
    recordCount: 16,
    hotFieldBytes: 8,
    coldFieldsBytes: 56,
    lineSizeBytes: 64,
    l1HitNs: 1,
    ramLatencyNs: 100,
  });

  expect(result.aos.lineTransfers).toBe(16);
  expect(result.aos.coalescedHits).toBe(0);
  expect(result.aos.bytesTransferred).toBe(1024);
  expect(result.aos.usefulBytes).toBe(128);
  expect(result.aos.cacheUtilization).toBeCloseTo(0.125, 9);
  expect(result.aos.totalLatencyNs).toBeCloseTo(1616, 9);

  expect(result.soa.lineTransfers).toBe(2);
  expect(result.soa.coalescedHits).toBe(14);
  expect(result.soa.bytesTransferred).toBe(128);
  expect(result.soa.usefulBytes).toBe(128);
  expect(result.soa.cacheUtilization).toBeCloseTo(1, 9);
  expect(result.soa.totalLatencyNs).toBeCloseTo(216, 9);

  expect(result.lineReductionRatio).toBeCloseTo(8, 9);
  expect(result.latencySpeedupRatio).toBeCloseTo(1616 / 216, 9);
});

// beginner mistake: computing transferred bytes as useful bytes instead of line transfers times line size
test('measures partial cache line utilization accurately on small batches', () => {
  const result = mod.compareAosVsSoa({
    recordCount: 2,
    hotFieldBytes: 8,
    coldFieldsBytes: 24,
    lineSizeBytes: 64,
    l1HitNs: 1,
    ramLatencyNs: 100,
  });

  expect(result.aos.bytesTransferred).toBe(64);
  expect(result.aos.usefulBytes).toBe(16);
  expect(result.aos.cacheUtilization).toBeCloseTo(0.25, 9);
  expect(result.soa.bytesTransferred).toBe(64);
  expect(result.soa.cacheUtilization).toBeCloseTo(0.25, 9);
});

test('handles zero records cleanly without dividing by zero', () => {
  const result = mod.compareAosVsSoa({
    recordCount: 0,
    hotFieldBytes: 8,
    coldFieldsBytes: 56,
    lineSizeBytes: 64,
    l1HitNs: 1,
    ramLatencyNs: 100,
  });

  expect(result.aos.cacheUtilization).toBe(0);
  expect(result.aos.amatNs).toBe(0);
  expect(result.lineReductionRatio).toBe(1);
  expect(result.latencySpeedupRatio).toBe(1);
});

test('rejects invalid record counts, field sizes, and non power of two lines', () => {
  expect(() =>
    mod.compareAosVsSoa({
      recordCount: -1,
      hotFieldBytes: 8,
      coldFieldsBytes: 8,
      lineSizeBytes: 64,
      l1HitNs: 1,
      ramLatencyNs: 100,
    }),
  ).toThrow();
  expect(() =>
    mod.compareAosVsSoa({
      recordCount: 4,
      hotFieldBytes: 128,
      coldFieldsBytes: 8,
      lineSizeBytes: 64,
      l1HitNs: 1,
      ramLatencyNs: 100,
    }),
  ).toThrow();
  expect(() =>
    mod.compareAosVsSoa({
      recordCount: 4,
      hotFieldBytes: 8,
      coldFieldsBytes: 8,
      lineSizeBytes: 48,
      l1HitNs: 1,
      ramLatencyNs: 100,
    }),
  ).toThrow();
});
