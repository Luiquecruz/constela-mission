test('computes single-level cache access time with memory penalty', () => {
  const report = mod.computeAmat([{ name: 'L1', hitTimeNs: 1, missRate: 0.05 }], 100);
  expect(report.amatNs).toBeCloseTo(6, 9);
  expect(report.breakdown).toHaveLength(2);
});

test('chains nested penalties across three cache levels and memory', () => {
  const report = mod.computeAmat(
    [
      { name: 'L1', hitTimeNs: 1, missRate: 0.05 },
      { name: 'L2', hitTimeNs: 4, missRate: 0.2 },
      { name: 'L3', hitTimeNs: 15, missRate: 0.25 },
    ],
    100,
  );
  expect(report.amatNs).toBeCloseTo(1.6, 9);
});

// beginner mistake: adding local miss rates flatly instead of multiplying upstream reach probabilities
test('multiplies cumulative miss rates instead of adding flat rates', () => {
  const report = mod.computeAmat(
    [
      { name: 'L1', hitTimeNs: 1, missRate: 0.1 },
      { name: 'L2', hitTimeNs: 5, missRate: 0.2 },
    ],
    100,
  );
  expect(report.amatNs).toBeCloseTo(3.5, 9);
});

test('reports per-level latency contributions summing to total time', () => {
  const report = mod.computeAmat(
    [
      { name: 'L1', hitTimeNs: 1, missRate: 0.05 },
      { name: 'L2', hitTimeNs: 4, missRate: 0.2 },
      { name: 'L3', hitTimeNs: 15, missRate: 0.25 },
    ],
    100,
  );
  expect(report.breakdown.map((entry) => entry.name)).toEqual(['L1', 'L2', 'L3', 'RAM']);
  expect(report.breakdown[0].contributionNs).toBeCloseTo(1.0, 9);
  expect(report.breakdown[1].contributionNs).toBeCloseTo(0.2, 9);
  expect(report.breakdown[2].contributionNs).toBeCloseTo(0.15, 9);
  expect(report.breakdown[3].contributionNs).toBeCloseTo(0.25, 9);
  const sum = report.breakdown.reduce((acc, entry) => acc + entry.contributionNs, 0);
  expect(sum).toBeCloseTo(report.amatNs, 9);
});

test('rejects empty hierarchies and out-of-range miss rates', () => {
  expect(() => mod.computeAmat([], 100)).toThrow();
  expect(() => mod.computeAmat([{ name: 'L1', hitTimeNs: 1, missRate: 1.2 }], 100)).toThrow();
  expect(() => mod.computeAmat([{ name: 'L1', hitTimeNs: -1, missRate: 0.1 }], 100)).toThrow();
  expect(() => mod.computeAmat([{ name: 'L1', hitTimeNs: 1, missRate: 0.1 }], -5)).toThrow();
  expect(() => mod.computeAmat(new Array(1) as Array<{ name: string; hitTimeNs: number; missRate: number }>, 100)).toThrow();
});
