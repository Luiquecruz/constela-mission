test('extracts items in ascending priority order with fifo tie breaking', () => {
  const pq = new mod.MinPriorityQueue();
  expect(pq.isEmpty).toBe(true);
  expect(pq.peek()).toBeNull();
  expect(pq.pop()).toBeNull();

  expect(pq.push('t1', 5)).toBe(0);
  expect(pq.push('t2', 2)).toBe(1);
  expect(pq.push('t3', 5)).toBe(0);
  expect(pq.push('t4', 1)).toBe(2);
  expect(pq.push('t5', 5)).toBe(0);

  expect(pq.size).toBe(5);
  expect(pq.peek()).toEqual({ id: 't4', priority: 1 });

  const drained: Array<{ id: string; priority: number }> = [];
  while (!pq.isEmpty) {
    drained.push(pq.pop()!);
  }
  expect(drained).toEqual([
    { id: 't4', priority: 1 },
    { id: 't2', priority: 2 },
    { id: 't1', priority: 5 },
    { id: 't3', priority: 5 },
    { id: 't5', priority: 5 },
  ]);
});

// beginner mistake: sifting down against the left child instead of the smaller of both children
test('selects the smaller child when restoring heap order during pop', () => {
  const pq = new mod.MinPriorityQueue();
  pq.push('root', 1);
  pq.push('left', 10);
  pq.push('right', 2);
  pq.push('leaf', 8);

  expect(pq.pop()).toEqual({ id: 'root', priority: 1 });
  expect(pq.peek()).toEqual({ id: 'right', priority: 2 });
  expect(pq.pop()).toEqual({ id: 'right', priority: 2 });
  expect(pq.pop()).toEqual({ id: 'leaf', priority: 8 });
  expect(pq.pop()).toEqual({ id: 'left', priority: 10 });
});

test('selects top k urgent tasks without sorting unrelated items', () => {
  const top = mod.scheduleTopK(
    [
      { id: 'low', priority: 50 },
      { id: 'critical-a', priority: 1 },
      { id: 'med', priority: 10 },
      { id: 'critical-b', priority: 1 },
    ],
    3,
  );
  expect(top).toEqual([
    { id: 'critical-a', priority: 1 },
    { id: 'critical-b', priority: 1 },
    { id: 'med', priority: 10 },
  ]);
  expect(mod.scheduleTopK([], 5)).toEqual([]);
});

test('rejects invalid priorities, non string identifiers, and negative limits', () => {
  const pq = new mod.MinPriorityQueue();
  expect(() => pq.push('', 1)).toThrow();
  expect(() => pq.push(123 as unknown as string, 1)).toThrow();
  expect(() => pq.push('ok', Number.NaN)).toThrow();
  expect(() => mod.scheduleTopK([], -1)).toThrow();
  expect(() => mod.scheduleTopK(new Array(1) as never[], 1)).toThrow();
});
