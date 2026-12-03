test('computes shallow and retained sizes across chains and subtrees', () => {
  const analysis = mod.analyzeHeapSnapshot({
    roots: ['app'],
    nodes: [
      { id: 'app', sizeBytes: 40, refs: ['cache', 'config'] },
      { id: 'cache', sizeBytes: 100, refs: ['entryA', 'entryB'] },
      { id: 'entryA', sizeBytes: 500, refs: [] },
      { id: 'entryB', sizeBytes: 300, refs: [] },
      { id: 'config', sizeBytes: 60, refs: [] },
    ],
  });

  expect(analysis.reachableCount).toBe(5);
  expect(analysis.totalReachableBytes).toBe(1000);
  expect(analysis.nodes).toEqual([
    { id: 'app', shallowBytes: 40, retainedBytes: 1000, immediateDominator: null },
    { id: 'cache', shallowBytes: 100, retainedBytes: 900, immediateDominator: 'app' },
    { id: 'entryA', shallowBytes: 500, retainedBytes: 500, immediateDominator: 'cache' },
    { id: 'entryB', shallowBytes: 300, retainedBytes: 300, immediateDominator: 'cache' },
    { id: 'config', shallowBytes: 60, retainedBytes: 60, immediateDominator: 'app' },
  ]);
});

// beginner mistake: counting all reachable descendants instead of only strictly dominated nodes in retained size
test('excludes diamond shared objects from a single branch retained size', () => {
  const analysis = mod.analyzeHeapSnapshot({
    roots: ['router'],
    nodes: [
      { id: 'router', sizeBytes: 20, refs: ['svcA', 'svcB'] },
      { id: 'svcA', sizeBytes: 30, refs: ['sharedPool'] },
      { id: 'svcB', sizeBytes: 50, refs: ['sharedPool'] },
      { id: 'sharedPool', sizeBytes: 1000, refs: [] },
    ],
  });

  const byId = new Map(analysis.nodes.map((n) => [n.id, n]));
  expect(byId.get('svcA')).toEqual({
    id: 'svcA',
    shallowBytes: 30,
    retainedBytes: 30,
    immediateDominator: 'router',
  });
  expect(byId.get('svcB')).toEqual({
    id: 'svcB',
    shallowBytes: 50,
    retainedBytes: 50,
    immediateDominator: 'router',
  });
  expect(byId.get('sharedPool')).toEqual({
    id: 'sharedPool',
    shallowBytes: 1000,
    retainedBytes: 1000,
    immediateDominator: 'router',
  });
  expect(byId.get('router')!.retainedBytes).toBe(1100);
});

test('ignores unreachable nodes and handles cycles during dominator analysis', () => {
  const analysis = mod.analyzeHeapSnapshot({
    roots: ['r'],
    nodes: [
      { id: 'r', sizeBytes: 10, refs: ['a'] },
      { id: 'a', sizeBytes: 20, refs: ['b'] },
      { id: 'b', sizeBytes: 30, refs: ['a'] },
      { id: 'dead1', sizeBytes: 9000, refs: ['dead2'] },
      { id: 'dead2', sizeBytes: 9000, refs: ['dead1'] },
    ],
  });

  expect(analysis.reachableCount).toBe(3);
  expect(analysis.totalReachableBytes).toBe(60);
  expect(analysis.nodes).toEqual([
    { id: 'r', shallowBytes: 10, retainedBytes: 60, immediateDominator: null },
    { id: 'a', shallowBytes: 20, retainedBytes: 50, immediateDominator: 'r' },
    { id: 'b', shallowBytes: 30, retainedBytes: 30, immediateDominator: 'a' },
  ]);
});

test('rejects duplicate node ids, negative sizes, and dangling references', () => {
  expect(() =>
    mod.analyzeHeapSnapshot({
      roots: ['a'],
      nodes: [
        { id: 'a', sizeBytes: 10, refs: [] },
        { id: 'a', sizeBytes: 20, refs: [] },
      ],
    }),
  ).toThrow();
  expect(() =>
    mod.analyzeHeapSnapshot({
      roots: ['a'],
      nodes: [{ id: 'a', sizeBytes: -5, refs: [] }],
    }),
  ).toThrow();
  expect(() =>
    mod.analyzeHeapSnapshot({
      roots: ['a'],
      nodes: [{ id: 'a', sizeBytes: 10, refs: ['ghost'] }],
    }),
  ).toThrow();
  expect(() =>
    mod.analyzeHeapSnapshot({
      roots: ['missingRoot'],
      nodes: [{ id: 'a', sizeBytes: 10, refs: [] }],
    }),
  ).toThrow();
});
