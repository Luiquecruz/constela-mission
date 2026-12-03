test('preserves objects reachable from roots and reclaims unreachable islands', () => {
  const gc = new mod.MarkSweepCollector();
  gc.allocate('rootObj', 100);
  gc.allocate('child', 200);
  gc.allocate('deadLeaf', 50);

  gc.addRoot('rootObj');
  gc.addReference('rootObj', 'child');

  const res = gc.collect();
  expect(res).toEqual({
    markedCount: 2,
    sweptCount: 1,
    reclaimedBytes: 50,
    liveBytes: 300,
    reclaimedIds: ['deadLeaf'],
  });
  expect(gc.liveIds()).toEqual(['child', 'rootObj']);
});

// beginner mistake: traversing cyclic graphs without checking the visited mark set before pushing neighbors
test('collects unreachable reference cycles without looping infinitely', () => {
  const gc = new mod.MarkSweepCollector();
  gc.allocate('anchor', 64);
  gc.allocate('cycB', 128);
  gc.allocate('cycA', 256);

  gc.addRoot('anchor');
  gc.addReference('anchor', 'cycA');
  gc.addReference('cycA', 'cycB');
  gc.addReference('cycB', 'cycA');
  gc.addReference('cycB', 'cycB');

  // While rooted via anchor -> cycA -> cycB -> cycA, everything survives.
  expect(gc.collect().sweptCount).toBe(0);

  // Detach cycA from anchor: the circular island is reclaimed safely.
  gc.removeReference('anchor', 'cycA');
  const sweep = gc.collect();
  expect(sweep).toEqual({
    markedCount: 1,
    sweptCount: 2,
    reclaimedBytes: 384,
    liveBytes: 64,
    reclaimedIds: ['cycA', 'cycB'],
  });
});

test('clears mark bits between cycles so newly unrooted objects are swept', () => {
  const gc = new mod.MarkSweepCollector();
  gc.allocate('session', 500);
  gc.addRoot('session');

  expect(gc.collect().markedCount).toBe(1);
  gc.removeRoot('session');

  const second = gc.collect();
  expect(second).toEqual({
    markedCount: 0,
    sweptCount: 1,
    reclaimedBytes: 500,
    liveBytes: 0,
    reclaimedIds: ['session'],
  });
  expect(gc.liveIds()).toEqual([]);
});

test('rejects invalid object sizes, duplicate allocations, and unknown identifiers', () => {
  const gc = new mod.MarkSweepCollector();
  gc.allocate('x', 16);
  expect(() => gc.allocate('x', 16)).toThrow();
  expect(() => gc.allocate('bad', 0)).toThrow();
  expect(() => gc.addRoot('missing')).toThrow();
  expect(() => gc.addReference('x', 'missing')).toThrow();
});
