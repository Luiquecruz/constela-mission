test('detects classic two thread circular wait deadlocks and clears them on release', () => {
  const mgr = new mod.LockManager(false);
  expect(mgr.acquire('t1', 'L1')).toEqual({ status: 'acquired', deadlocked: false, cycle: null });
  expect(mgr.acquire('t2', 'L2')).toEqual({ status: 'acquired', deadlocked: false, cycle: null });

  expect(mgr.acquire('t1', 'L2')).toEqual({ status: 'blocked', deadlocked: false, cycle: null });
  expect(mgr.acquire('t2', 'L1')).toEqual({
    status: 'blocked',
    deadlocked: true,
    cycle: ['t1', 't2'],
  });
  expect(mgr.detectDeadlocks()).toEqual([['t1', 't2']]);

  expect(mgr.release('t2', 'L2')).toBe('t1');
  expect(mgr.detectDeadlocks()).toEqual([]);
});

// beginner mistake: checking only two thread direct swaps instead of arbitrary multi hop cycles in the wait for graph
test('detects three thread and multi hop circular wait cycles across locks', () => {
  const mgr = new mod.LockManager(false);
  mgr.acquire('t1', 'L1');
  mgr.acquire('t2', 'L2');
  mgr.acquire('t3', 'L3');

  expect(mgr.acquire('t1', 'L2')).toEqual({ status: 'blocked', deadlocked: false, cycle: null });
  expect(mgr.acquire('t2', 'L3')).toEqual({ status: 'blocked', deadlocked: false, cycle: null });
  expect(mgr.acquire('t3', 'L1')).toEqual({
    status: 'blocked',
    deadlocked: true,
    cycle: ['t1', 't2', 't3'],
  });
  expect(mgr.detectDeadlocks()).toEqual([['t1', 't2', 't3']]);
});

test('prevents circular wait deadlocks when canonical lock ordering is enforced', () => {
  const mgr = new mod.LockManager(true);
  expect(mgr.acquire('t1', 'A').status).toBe('acquired');
  expect(mgr.acquire('t1', 'B').status).toBe('acquired');
  mgr.release('t1', 'B');
  mgr.release('t1', 'A');

  expect(mgr.acquire('t2', 'B').status).toBe('acquired');
  expect(() => mgr.acquire('t2', 'A')).toThrow();
  expect(mgr.detectDeadlocks()).toEqual([]);
});

test('rejects invalid lock identifiers, duplicate waiting, and non owner releases', () => {
  const mgr = new mod.LockManager(false);
  expect(() => mgr.acquire('  ', 'L1')).toThrow();
  mgr.acquire('t1', 'L1');
  expect(() => mgr.acquire('t1', 'L1')).toThrow();
  expect(() => mgr.release('t2', 'L1')).toThrow();

  mgr.acquire('t2', 'L2');
  mgr.acquire('t2', 'L1');
  expect(() => mgr.acquire('t2', 'L3')).toThrow();
});
