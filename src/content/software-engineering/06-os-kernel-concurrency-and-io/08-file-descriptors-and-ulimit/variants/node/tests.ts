test('reserves standard descriptors and allocates lowest unused fd slots on open and close', () => {
  const table = new mod.FileDescriptorTable(6, 16);
  expect(table.stats()).toEqual({
    softLimit: 6,
    hardLimit: 16,
    openFdCount: 3,
    activeOfdCount: 3,
    lowestFreeFd: 3,
  });

  const fd3 = table.open('/var/log/app.log', 'file');
  const fd4 = table.open('tcp://10.0.0.1:5432', 'socket');
  const fd5 = table.open('pipe:[101]', 'pipe');
  expect(fd3).toBe(3);
  expect(fd4).toBe(4);
  expect(fd5).toBe(5);
  expect(table.stats().lowestFreeFd).toBeNull();
  expect(() => table.open('/tmp/overflow.txt')).toThrow();

  expect(table.close(fd4)).toEqual({ closedFd: 4, underlyingReleased: true });
  expect(table.stats().lowestFreeFd).toBe(4);
  expect(table.open('/tmp/reclaimed.txt')).toBe(4);
});

// beginner mistake: releasing the underlying open file description immediately on close when duplicate descriptors still exist
test('shares open file descriptions across dup and releases only when final descriptor closes', () => {
  const table = new mod.FileDescriptorTable(8, 16);
  const orig = table.open('/var/data/segment.sst', 'file');
  const copy = table.dup(orig);
  expect(orig).toBe(3);
  expect(copy).toBe(4);
  expect(table.stats()).toEqual({
    softLimit: 8,
    hardLimit: 16,
    openFdCount: 5,
    activeOfdCount: 4,
    lowestFreeFd: 5,
  });

  expect(table.close(orig)).toEqual({ closedFd: 3, underlyingReleased: false });
  expect(table.stats().activeOfdCount).toBe(4);

  expect(table.close(copy)).toEqual({ closedFd: 4, underlyingReleased: true });
  expect(table.stats().activeOfdCount).toBe(3);
  expect(() => table.dup(orig)).toThrow();
});

test('enforces dynamic soft limit adjustments without exceeding hard limit', () => {
  const table = new mod.FileDescriptorTable(4, 6);
  const fd3 = table.open('/tmp/a', 'file');
  expect(fd3).toBe(3);
  expect(() => table.dup(fd3)).toThrow();

  table.setSoftLimit(6);
  const fd4 = table.dup(fd3);
  const fd5 = table.open('/tmp/b', 'socket');
  expect(fd4).toBe(4);
  expect(fd5).toBe(5);
  expect(() => table.setSoftLimit(7)).toThrow();

  table.setSoftLimit(3);
  expect(table.stats().lowestFreeFd).toBeNull();
  expect(() => table.open('/tmp/c')).toThrow();
  expect(table.close(fd5)).toEqual({ closedFd: 5, underlyingReleased: true });
});

test('rejects invalid constructor limits, closed descriptors, and invalid paths', () => {
  expect(() => new mod.FileDescriptorTable(2, 10)).toThrow();
  expect(() => new mod.FileDescriptorTable(12, 10)).toThrow();
  expect(() => new mod.FileDescriptorTable(10, 70000)).toThrow();

  const table = new mod.FileDescriptorTable(5, 10);
  expect(() => table.open('   ')).toThrow();
  expect(() => table.close(99)).toThrow();
  expect(() => table.dup(99)).toThrow();
  expect(() => table.setSoftLimit(2)).toThrow();
});
