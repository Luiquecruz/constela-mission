test('keeps level triggered descriptors ready across waits until fully drained', () => {
  const ep = new mod.EpollSimulator();
  ep.register(10, 'level');
  ep.register(4, 'level');
  ep.pushData(10, 500);
  ep.pushData(4, 200);

  expect(ep.wait(10)).toEqual([
    { fd: 4, unreadBytes: 200, triggerMode: 'level' },
    { fd: 10, unreadBytes: 500, triggerMode: 'level' },
  ]);

  expect(ep.read(4, 120)).toEqual({ drainedBytes: 120, remainingBytes: 80 });
  expect(ep.read(10, 500)).toEqual({ drainedBytes: 500, remainingBytes: 0 });

  expect(ep.wait(10)).toEqual([{ fd: 4, unreadBytes: 80, triggerMode: 'level' }]);
  expect(ep.read(4, 100)).toEqual({ drainedBytes: 80, remainingBytes: 0 });
  expect(ep.wait(10)).toEqual([]);
});

// beginner mistake: expecting edge triggered mode to fire again on partial reads without new incoming data
test('disarms edge triggered descriptors on wait even after partial reads until new data arrives', () => {
  const ep = new mod.EpollSimulator();
  ep.register(7, 'edge');
  ep.pushData(7, 300);

  expect(ep.wait(4)).toEqual([{ fd: 7, unreadBytes: 300, triggerMode: 'edge' }]);
  expect(ep.read(7, 100)).toEqual({ drainedBytes: 100, remainingBytes: 200 });

  expect(ep.wait(4)).toEqual([]);
  expect(ep.stats().readyCount).toBe(0);

  ep.pushData(7, 50);
  expect(ep.wait(4)).toEqual([{ fd: 7, unreadBytes: 250, triggerMode: 'edge' }]);
  expect(ep.read(7, 500)).toEqual({ drainedBytes: 250, remainingBytes: 0 });
});

test('caps events by max events per wait while keeping overflow edges armed and tracking scan savings', () => {
  const ep = new mod.EpollSimulator();
  for (let fd = 100; fd < 150; fd++) {
    ep.register(fd, 'edge');
  }
  ep.pushData(101, 64);
  ep.pushData(110, 128);
  ep.pushData(120, 256);

  const batch1 = ep.wait(2);
  expect(batch1).toEqual([
    { fd: 101, unreadBytes: 64, triggerMode: 'edge' },
    { fd: 110, unreadBytes: 128, triggerMode: 'edge' },
  ]);
  expect(ep.stats().readyCount).toBe(1);

  const batch2 = ep.wait(2);
  expect(batch2).toEqual([{ fd: 120, unreadBytes: 256, triggerMode: 'edge' }]);

  const st = ep.stats();
  expect(st.registeredCount).toBe(50);
  expect(st.totalReadyScans).toBe(3);
  expect(st.totalPollEquivalentScans).toBe(100);
});

test('validates descriptor registration, bounds, and unregister cleanup', () => {
  const ep = new mod.EpollSimulator();
  expect(() => ep.register(-1, 'level')).toThrow();
  ep.register(3, 'level');
  expect(() => ep.register(3, 'edge')).toThrow();
  expect(() => ep.pushData(3, 0)).toThrow();
  expect(() => ep.read(3, 0)).toThrow();
  expect(() => ep.wait(0)).toThrow();

  ep.unregister(3);
  expect(() => ep.unregister(3)).toThrow();
  expect(() => ep.pushData(3, 10)).toThrow();
});
