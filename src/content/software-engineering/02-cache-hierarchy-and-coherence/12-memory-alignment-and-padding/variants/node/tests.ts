test('aligns fields to natural boundaries and computes internal padding', () => {
  const report = mod.layoutStruct([
    { name: 'flag', size: 1, align: 1 },
    { name: 'count', size: 8, align: 8 },
    { name: 'tag', size: 4, align: 4 },
  ]);
  expect(report.fields).toEqual([
    { name: 'flag', offset: 0, size: 1, cacheLine: 0 },
    { name: 'count', offset: 8, size: 8, cacheLine: 0 },
    { name: 'tag', offset: 16, size: 4, cacheLine: 0 },
  ]);
  expect(report.structAlign).toBe(8);
  expect(report.totalSize).toBe(24);
  expect(report.paddingBytes).toBe(11);
});

test('adds tail padding so total size is a multiple of struct alignment', () => {
  const report = mod.layoutStruct([
    { name: 'id', size: 8, align: 8 },
    { name: 'active', size: 1, align: 1 },
  ]);
  expect(report.totalSize).toBe(16);
  expect(report.structAlign).toBe(8);
  expect(report.paddingBytes).toBe(7);
});

// beginner mistake: packing concurrently written counters without cache-line isolation leaves them on cache line 0
test('places isolated hot counters on distinct cache lines', () => {
  const report = mod.layoutStruct(
    [
      { name: 'workerA', size: 8, align: 8, isolateLine: true },
      { name: 'workerB', size: 8, align: 8, isolateLine: true },
    ],
    64,
  );
  expect(report.fields).toEqual([
    { name: 'workerA', offset: 0, size: 8, cacheLine: 0 },
    { name: 'workerB', offset: 64, size: 8, cacheLine: 1 },
  ]);
  expect(report.structAlign).toBe(64);
  expect(report.totalSize).toBe(128);
  expect(report.paddingBytes).toBe(112);
});

test('reduces wasted padding when fields are ordered largest first', () => {
  const unsorted = mod.layoutStruct([
    { name: 'a', size: 1, align: 1 },
    { name: 'b', size: 8, align: 8 },
    { name: 'c', size: 1, align: 1 },
  ]);
  const sorted = mod.layoutStruct([
    { name: 'b', size: 8, align: 8 },
    { name: 'a', size: 1, align: 1 },
    { name: 'c', size: 1, align: 1 },
  ]);
  expect(unsorted.totalSize).toBe(24);
  expect(sorted.totalSize).toBe(16);
  expect(sorted.paddingBytes).toBeLessThan(unsorted.paddingBytes);
});

test('rejects invalid alignments, duplicate names, and empty structs', () => {
  expect(() => mod.layoutStruct([])).toThrow();
  expect(() => mod.layoutStruct([{ name: 'x', size: 4, align: 3 }])).toThrow();
  expect(() =>
    mod.layoutStruct([
      { name: 'x', size: 4, align: 4 },
      { name: 'x', size: 4, align: 4 },
    ]),
  ).toThrow();
  expect(() => mod.layoutStruct([{ name: 'x', size: 4, align: 4 }], 48)).toThrow();
  expect(() => mod.layoutStruct(new Array(1) as Array<{ name: string; size: number; align: number }>)).toThrow();
});
