test('transitions from invalid to exclusive and silently upgrades to modified', () => {
  const report = mod.simulateMesi(2, [
    { core: 0, op: 'read' },
    { core: 0, op: 'write' },
  ]);
  expect(report).toEqual({
    states: ['M', 'I'],
    invalidations: 0,
    writebacks: 0,
    busTransactions: 1,
  });
});

test('downgrades exclusive lines to shared when another core reads', () => {
  const report = mod.simulateMesi(3, [
    { core: 0, op: 'read' },
    { core: 1, op: 'read' },
  ]);
  expect(report).toEqual({
    states: ['S', 'S', 'I'],
    invalidations: 0,
    writebacks: 0,
    busTransactions: 2,
  });
});

test('flushes modified data before sharing on a remote read', () => {
  const report = mod.simulateMesi(2, [
    { core: 0, op: 'write' },
    { core: 1, op: 'read' },
  ]);
  expect(report).toEqual({
    states: ['S', 'S'],
    invalidations: 0,
    writebacks: 1,
    busTransactions: 2,
  });
});

// beginner mistake: forgetting to invalidate every other Shared core on a write upgrade (leaving stale S copies)
test('invalidates all other sharers on a write upgrade', () => {
  const report = mod.simulateMesi(3, [
    { core: 0, op: 'read' },
    { core: 1, op: 'read' },
    { core: 2, op: 'read' },
    { core: 1, op: 'write' },
  ]);
  expect(report).toEqual({
    states: ['I', 'M', 'I'],
    invalidations: 2,
    writebacks: 0,
    busTransactions: 4,
  });
});

test('rejects out-of-range cores and unknown memory operations', () => {
  expect(() => mod.simulateMesi(0, [])).toThrow();
  expect(() => mod.simulateMesi(2, [{ core: 2, op: 'read' }])).toThrow();
  expect(() => mod.simulateMesi(2, [{ core: 0, op: 'flush' as 'read' }])).toThrow();
  expect(() => mod.simulateMesi(2, new Array(1) as Array<{ core: number; op: 'read' | 'write' }>)).toThrow();
});
