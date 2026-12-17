// beginner mistake: appending duplicate keys on set instead of updating the existing entry in place
test('updates existing keys in place without growing size or duplicating entries', () => {
  const table = new mod.ChainingHashTable(1);
  expect(table.set('alpha', 'v1')).toBe(0);
  expect(table.set('beta', 'b1')).toBe(1);
  expect(table.set('alpha', 'v2')).toBe(1);
  expect(table.set('beta', 'b2')).toBe(2);

  expect(table.get('alpha')).toEqual({ found: true, value: 'v2', comparisons: 1 });
  expect(table.get('beta')).toEqual({ found: true, value: 'b2', comparisons: 2 });
  expect(table.stats()).toEqual({
    size: 2,
    bucketCount: 1,
    loadFactor: 2,
    maxChainLength: 2,
    nonEmptyBuckets: 1,
  });
});

test('deletes keys cleanly and tracks missing lookup comparisons', () => {
  const table = new mod.ChainingHashTable(1);
  table.set('k1', '1');
  table.set('k2', '2');
  table.set('k3', '3');

  expect(table.get('missing')).toEqual({ found: false, value: null, comparisons: 3 });
  expect(table.delete('k2')).toBe(true);
  expect(table.delete('k2')).toBe(false);
  expect(table.get('k3')).toEqual({ found: true, value: '3', comparisons: 2 });
  expect(table.stats().size).toBe(2);
});

test('distributes entries across multiple buckets and reports load metrics', () => {
  const table = new mod.ChainingHashTable(8);
  for (let i = 0; i < 6; i++) {
    table.set(`item-${i}`, `val-${i}`);
  }
  const s = table.stats();
  expect(s.size).toBe(6);
  expect(s.bucketCount).toBe(8);
  expect(s.loadFactor).toBeCloseTo(0.75, 9);
  expect(s.nonEmptyBuckets).toBeGreaterThanOrEqual(1);
  expect(s.maxChainLength).toBeGreaterThanOrEqual(1);
});

test('rejects invalid bucket counts and non string keys or values', () => {
  expect(() => new mod.ChainingHashTable(0)).toThrow();
  expect(() => new mod.ChainingHashTable(100_001)).toThrow();
  const table = new mod.ChainingHashTable(4);
  expect(() => table.set(123 as unknown as string, 'ok')).toThrow();
  expect(() => table.set('ok', 123 as unknown as string)).toThrow();
  expect(() => table.get(null as unknown as string)).toThrow();
});
