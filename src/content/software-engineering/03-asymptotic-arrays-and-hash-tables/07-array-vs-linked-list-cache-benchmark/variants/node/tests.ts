// beginner mistake: adding L1 hit latency only on coalesced hits instead of charging every memory access
test('charges hit latency on every access and quantifies contiguous speedup', () => {
  const linked = Array.from({ length: 16 }, (_, i) => i * 128);
  const result = mod.compareTraversalLocality({
    itemCount: 16,
    arrayElementBytes: 4,
    linkedNodeAddresses: linked,
    lineSizeBytes: 64,
    l1HitNs: 1,
    ramLatencyNs: 100,
  });

  expect(result.arrayResult.lineTransfers).toBe(1);
  expect(result.arrayResult.coalescedHits).toBe(15);
  expect(result.arrayResult.totalLatencyNs).toBeCloseTo(116, 9);
  expect(result.arrayResult.amatNs).toBeCloseTo(7.25, 9);

  expect(result.linkedListResult.lineTransfers).toBe(16);
  expect(result.linkedListResult.coalescedHits).toBe(0);
  expect(result.linkedListResult.totalLatencyNs).toBeCloseTo(1616, 9);
  expect(result.linkedListResult.amatNs).toBeCloseTo(101, 9);

  expect(result.speedupRatio).toBeCloseTo(1616 / 116, 9);
});

test('counts partial coalescing when multi line contiguous scans cross boundaries', () => {
  const linked = [0, 64, 128, 192, 0, 64, 128, 192];
  const result = mod.compareTraversalLocality({
    itemCount: 8,
    arrayElementBytes: 16,
    linkedNodeAddresses: linked,
    lineSizeBytes: 64,
    l1HitNs: 2,
    ramLatencyNs: 80,
  });

  expect(result.arrayResult.lineTransfers).toBe(2);
  expect(result.arrayResult.coalescedHits).toBe(6);
  expect(result.linkedListResult.lineTransfers).toBe(8);
  expect(result.speedupRatio).toBeCloseTo((8 * 2 + 8 * 80) / (8 * 2 + 2 * 80), 9);
});

test('handles empty traversal traces without zero division', () => {
  const result = mod.compareTraversalLocality({
    itemCount: 0,
    arrayElementBytes: 4,
    linkedNodeAddresses: [],
    lineSizeBytes: 64,
    l1HitNs: 1,
    ramLatencyNs: 100,
  });

  expect(result.arrayResult.amatNs).toBe(0);
  expect(result.linkedListResult.amatNs).toBe(0);
  expect(result.speedupRatio).toBe(1);
});

test('rejects mismatched counts, negative addresses, and invalid line sizes', () => {
  expect(() =>
    mod.compareTraversalLocality({
      itemCount: 2,
      arrayElementBytes: 4,
      linkedNodeAddresses: [0],
      lineSizeBytes: 64,
      l1HitNs: 1,
      ramLatencyNs: 100,
    }),
  ).toThrow();
  expect(() =>
    mod.compareTraversalLocality({
      itemCount: 1,
      arrayElementBytes: 4,
      linkedNodeAddresses: [-8],
      lineSizeBytes: 64,
      l1HitNs: 1,
      ramLatencyNs: 100,
    }),
  ).toThrow();
  expect(() =>
    mod.compareTraversalLocality({
      itemCount: 1,
      arrayElementBytes: 4,
      linkedNodeAddresses: [0],
      lineSizeBytes: 48,
      l1HitNs: 1,
      ramLatencyNs: 100,
    }),
  ).toThrow();
  expect(() =>
    mod.compareTraversalLocality({
      itemCount: 1,
      arrayElementBytes: 4,
      linkedNodeAddresses: new Array(1) as number[],
      lineSizeBytes: 64,
      l1HitNs: 1,
      ramLatencyNs: 100,
    }),
  ).toThrow();
});
