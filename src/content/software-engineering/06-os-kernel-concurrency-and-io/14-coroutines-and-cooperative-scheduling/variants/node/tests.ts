test('multiplexes cooperative tasks across yield slices and async io suspensions', () => {
  const sched = new mod.CooperativeScheduler({ hogWarningSteps: 10 });
  sched.spawn('req-io', [
    { type: 'COMPUTE', steps: 1 },
    { type: 'AWAIT_IO', waitTicks: 3 },
    { type: 'COMPUTE', steps: 1 },
  ]);
  sched.spawn('fast-yield', [
    { type: 'COMPUTE', steps: 2 },
    { type: 'YIELD' },
    { type: 'COMPUTE', steps: 2 },
  ]);
  sched.spawn('fast-sync', [{ type: 'COMPUTE', steps: 1 }]);

  const summary = sched.runUntilComplete(100);
  expect(summary).toEqual({
    ticksElapsed: 4,
    totalComputeSteps: 7,
    yieldCount: 1,
    ioSuspensions: 1,
    completedOrder: ['fast-sync', 'fast-yield', 'req-io'],
    hoggingTasks: [],
    maxContinuousComputeSteps: 2,
  });
});

// beginner mistake: assuming back to back compute steps yield automatically without an explicit yield or async wait
test('detects cpu hogging when consecutive compute operations exceed budget without yielding', () => {
  const sched = new mod.CooperativeScheduler({ hogWarningSteps: 5 });
  sched.spawn('cpu-hog', [
    { type: 'COMPUTE', steps: 4 },
    { type: 'COMPUTE', steps: 3 },
  ]);
  sched.spawn('good-peer', [
    { type: 'COMPUTE', steps: 4 },
    { type: 'YIELD' },
    { type: 'COMPUTE', steps: 4 },
  ]);

  const summary = sched.runUntilComplete(50);
  expect(summary.hoggingTasks).toEqual(['cpu-hog']);
  expect(summary.maxContinuousComputeSteps).toBe(7);
  expect(summary.completedOrder).toEqual(['cpu-hog', 'good-peer']);
  expect(summary.yieldCount).toBe(1);
});

test('completes trailing io suspension only after its wait ticks elapse', () => {
  const sched = new mod.CooperativeScheduler({ hogWarningSteps: 10 });
  sched.spawn('tail-io', [
    { type: 'COMPUTE', steps: 1 },
    { type: 'AWAIT_IO', waitTicks: 4 },
  ]);
  sched.spawn('immediate', [{ type: 'COMPUTE', steps: 1 }]);

  const summary = sched.runUntilComplete(20);
  expect(summary.ticksElapsed).toBe(5);
  expect(summary.completedOrder).toEqual(['immediate', 'tail-io']);
  expect(summary.ioSuspensions).toBe(1);
});

test('rejects invalid scheduler configuration, duplicate tasks, invalid ops, and max tick overflow', () => {
  expect(() => new mod.CooperativeScheduler({ hogWarningSteps: 0 })).toThrow();

  const sched = new mod.CooperativeScheduler({ hogWarningSteps: 5 });
  expect(() => sched.spawn('  ', [{ type: 'YIELD' }])).toThrow();
  expect(() => sched.spawn('a', [])).toThrow();
  expect(() => sched.spawn('b', [{ type: 'COMPUTE', steps: 0 }])).toThrow();
  sched.spawn('slow', [{ type: 'AWAIT_IO', waitTicks: 10 }]);
  expect(() => sched.spawn('slow', [{ type: 'YIELD' }])).toThrow();
  expect(() => sched.runUntilComplete(5)).toThrow();
});
