// beginner mistake: clearing deleted slots back to EMPTY instead of tombstones, breaking later probe lookups
test('preserves lookup chains across deletions with tombstones', () => {
  const table = new mod.OpenAddressingTable(5, 'linear', () => 1);
  expect(table.insert('k1', 'v1')).toEqual({ probes: 1, swaps: 0 });
  expect(table.insert('k2', 'v2')).toEqual({ probes: 2, swaps: 0 });
  expect(table.insert('k3', 'v3')).toEqual({ probes: 3, swaps: 0 });

  expect(table.delete('k2')).toBe(true);
  expect(table.delete('k2')).toBe(false);
  expect(table.get('k3')).toEqual({ found: true, value: 'v3', probes: 3 });

  expect(table.insert('k4', 'v4').probes).toBeGreaterThanOrEqual(2);
  expect(table.get('k4').found).toBe(true);
  expect(table.stats().tombstones).toBe(0);
  expect(table.stats().size).toBe(3);
});

test('balances probe distances and terminates misses early under robin hood hashing', () => {
  const hashes: Record<string, number> = { a: 0, b: 1, c: 0, missing: 0 };
  const table = new mod.OpenAddressingTable(5, 'robin-hood', (k) => hashes[k] ?? 0);

  expect(table.insert('a', '1')).toEqual({ probes: 1, swaps: 0 });
  expect(table.insert('b', '2')).toEqual({ probes: 1, swaps: 0 });
  expect(table.insert('c', '3')).toEqual({ probes: 3, swaps: 1 });

  expect(table.stats().maxProbeDistance).toBe(1);
  expect(table.get('b')).toEqual({ found: true, value: '2', probes: 2 });
  expect(table.get('c')).toEqual({ found: true, value: '3', probes: 2 });
  expect(table.get('missing')).toEqual({ found: false, value: null, probes: 3 });
});

test('updates existing keys in place without exceeding table capacity', () => {
  const table = new mod.OpenAddressingTable(2, 'linear', () => 0);
  table.insert('x', '1');
  table.insert('y', '2');
  expect(table.insert('y', '20')).toEqual({ probes: 2, swaps: 0 });
  expect(table.get('y')).toEqual({ found: true, value: '20', probes: 2 });
  expect(() => table.insert('z', '3')).toThrow();
});

test('rejects invalid capacities, strategies, and key types', () => {
  expect(() => new mod.OpenAddressingTable(0)).toThrow();
  expect(() => new mod.OpenAddressingTable(100_001)).toThrow();
  expect(() => new mod.OpenAddressingTable(4, 'quadratic' as 'linear')).toThrow();
  const table = new mod.OpenAddressingTable(4);
  expect(() => table.insert(123 as unknown as string, 'v')).toThrow();
  expect(() => table.insert('k', null as unknown as string)).toThrow();
});

test('keeps robin hood lookups accurate after reusing tombstone slots', () => {
  const hashes: Record<string, number> = { a: 0, b: 0, c: 0, d: 1 };
  const table = new mod.OpenAddressingTable(5, 'robin-hood', (k) => hashes[k] ?? 0);
  table.insert('a', '1');
  table.insert('b', '2');
  table.insert('c', '3');
  expect(table.delete('b')).toBe(true);
  table.insert('d', '4');

  expect(table.get('c')).toEqual({ found: true, value: '3', probes: 3 });
  expect(table.insert('c', '30').probes).toBe(3);
  expect(table.get('c')).toEqual({ found: true, value: '30', probes: 3 });
  expect(table.stats().size).toBe(3);
});
