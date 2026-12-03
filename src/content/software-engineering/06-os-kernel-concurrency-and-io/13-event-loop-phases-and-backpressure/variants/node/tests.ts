test('executes macrotask phases in libuv order and respects future timer deadlines', () => {
  const loop = new mod.EventLoopEngine({
    maxMicrotasksPerTurn: 10,
    highWaterMark: 1024,
    lowWaterMark: 256,
  });

  loop.enqueueClose('sock-close');
  loop.enqueueCheck('immediate-1');
  loop.enqueueIo('sock-read');
  loop.scheduleTimer('t-future', 20);
  loop.scheduleTimer('t-due-b', 10);
  loop.scheduleTimer('t-due-a', 5);
  loop.enqueueMicrotask('p1');

  const tick10 = loop.runTick(10);
  expect(tick10.tick).toBe(10);
  expect(tick10.executed).toEqual([
    { phase: 'timers', id: 't-due-a' },
    { phase: 'timers', id: 't-due-b' },
    { phase: 'microtask', id: 'p1' },
    { phase: 'io', id: 'sock-read' },
    { phase: 'check', id: 'immediate-1' },
    { phase: 'close', id: 'sock-close' },
  ]);
  expect(tick10.microtasksRun).toBe(1);
  expect(tick10.microtaskBudgetHit).toBe(false);

  const tick20 = loop.runTick(20);
  expect(tick20.executed).toEqual([{ phase: 'timers', id: 't-future' }]);
});

test('caps runaway microtasks per turn to prevent starvation of subsequent macrotasks', () => {
  const loop = new mod.EventLoopEngine({
    maxMicrotasksPerTurn: 2,
    highWaterMark: 1024,
    lowWaterMark: 256,
  });

  loop.scheduleTimer('heartbeat', 1);
  loop.enqueueMicrotask('m1');
  loop.enqueueMicrotask('m2');
  loop.enqueueMicrotask('m3');
  loop.enqueueIo('net-packet');

  const first = loop.runTick(1);
  expect(first.executed).toEqual([
    { phase: 'timers', id: 'heartbeat' },
    { phase: 'microtask', id: 'm1' },
    { phase: 'microtask', id: 'm2' },
    { phase: 'io', id: 'net-packet' },
  ]);
  expect(first.microtasksRun).toBe(2);
  expect(first.microtaskBudgetHit).toBe(true);
  expect(first.pendingMicrotasks).toBe(1);

  const second = loop.runTick(2);
  expect(second.executed).toEqual([{ phase: 'microtask', id: 'm3' }]);
  expect(second.microtaskBudgetHit).toBe(false);
  expect(second.pendingMicrotasks).toBe(0);
});

// beginner mistake: clearing stream backpressure immediately below high water mark instead of waiting for low water mark hysteresis
test('maintains stream backpressure hysteresis until buffer drains down to low water mark', () => {
  const loop = new mod.EventLoopEngine({
    maxMicrotasksPerTurn: 5,
    highWaterMark: 1000,
    lowWaterMark: 300,
  });

  expect(loop.writeStream(600)).toEqual({ bufferedBytes: 600, applyBackpressure: false });
  expect(loop.writeStream(400)).toEqual({ bufferedBytes: 1000, applyBackpressure: true });

  expect(loop.consumeStream(400)).toEqual({
    drainedBytes: 400,
    bufferedBytes: 600,
    applyBackpressure: true,
  });

  expect(loop.consumeStream(300)).toEqual({
    drainedBytes: 300,
    bufferedBytes: 300,
    applyBackpressure: false,
  });

  expect(loop.consumeStream(500)).toEqual({
    drainedBytes: 300,
    bufferedBytes: 0,
    applyBackpressure: false,
  });
});

test('rejects invalid engine configuration and negative tick or empty callback inputs', () => {
  expect(
    () => new mod.EventLoopEngine({ maxMicrotasksPerTurn: 0, highWaterMark: 100, lowWaterMark: 10 }),
  ).toThrow();
  expect(
    () => new mod.EventLoopEngine({ maxMicrotasksPerTurn: 4, highWaterMark: 100, lowWaterMark: 100 }),
  ).toThrow();

  const loop = new mod.EventLoopEngine({
    maxMicrotasksPerTurn: 4,
    highWaterMark: 100,
    lowWaterMark: 20,
  });
  expect(() => loop.scheduleTimer(' ', 1)).toThrow();
  expect(() => loop.scheduleTimer('t', -1)).toThrow();
  expect(() => loop.writeStream(0)).toThrow();
  expect(() => loop.consumeStream(0)).toThrow();
  expect(() => loop.runTick(-5)).toThrow();
});
