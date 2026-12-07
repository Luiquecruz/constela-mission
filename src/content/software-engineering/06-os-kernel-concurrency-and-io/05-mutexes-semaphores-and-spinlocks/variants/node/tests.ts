test('enforces mutual exclusion and fifo waiter handoff on mutex unlock', () => {
  const m = new mod.Mutex();
  expect(m.lock('t1')).toBe('acquired');
  expect(m.tryLock('t2')).toBe(false);
  expect(m.lock('t2')).toBe('queued');
  expect(m.lock('t3')).toBe('queued');
  expect(m.state()).toEqual({ owner: 't1', waiters: ['t2', 't3'] });

  expect(m.unlock('t1')).toBe('t2');
  expect(m.state()).toEqual({ owner: 't2', waiters: ['t3'] });
  expect(m.unlock('t2')).toBe('t3');
  expect(m.unlock('t3')).toBeNull();
  expect(m.state()).toEqual({ owner: null, waiters: [] });
});

// beginner mistake: allowing a non owner thread to unlock a mutex or failing to hand off to the first fifo waiter
test('rejects unlock calls from threads that do not own the mutex', () => {
  const m = new mod.Mutex();
  m.lock('owner');
  m.lock('waiter');

  expect(() => m.unlock('intruder')).toThrow();
  expect(() => m.unlock('waiter')).toThrow();
  expect(m.state()).toEqual({ owner: 'owner', waiters: ['waiter'] });
});

test('bounds concurrent permits with counting semaphores and wakes queued waiters', () => {
  const sem = new mod.CountingSemaphore(2, 2);
  expect(sem.acquire('w1')).toBe('acquired');
  expect(sem.acquire('w2')).toBe('acquired');
  expect(sem.acquire('w3')).toBe('queued');
  expect(sem.state()).toEqual({ permits: 0, maxPermits: 2, waiters: ['w3'] });

  expect(sem.release()).toBe('w3');
  expect(sem.state()).toEqual({ permits: 0, maxPermits: 2, waiters: [] });
  expect(sem.release()).toBeNull();
  expect(sem.release()).toBeNull();
  expect(sem.state().permits).toBe(2);
  expect(() => sem.release()).toThrow();
});

test('recommends spinlocks only when lock hold time is shorter than context switch round trip', () => {
  const shortHold = mod.compareSpinVsSleep({
    holdDurationNs: 190,
    contextSwitchNs: 1500,
    spinPollNs: 25,
  });
  expect(shortHold).toEqual({
    spinCpuBurnNs: 200,
    spinWakeupLatencyNs: 200,
    sleepCpuBurnNs: 3000,
    sleepWakeupLatencyNs: 3190,
    recommended: 'spinlock',
  });

  const longHold = mod.compareSpinVsSleep({
    holdDurationNs: 5000,
    contextSwitchNs: 1500,
    spinPollNs: 25,
  });
  expect(longHold.recommended).toBe('mutex');

  expect(() =>
    mod.compareSpinVsSleep({ holdDurationNs: 0, contextSwitchNs: 100, spinPollNs: 10 }),
  ).toThrow();
  expect(() => new mod.CountingSemaphore(2, 3)).toThrow();
});
