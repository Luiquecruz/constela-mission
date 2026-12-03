test('supports basic enqueue, peek, dequeue, and wrap around in reject mode', () => {
  const q = new mod.RingBuffer(3, 'reject');
  expect(q.isEmpty).toBe(true);
  expect(q.dequeue()).toBeNull();
  expect(q.peek()).toBeNull();

  expect(q.enqueue(10)).toBe(true);
  expect(q.enqueue(20)).toBe(true);
  expect(q.enqueue(30)).toBe(true);
  expect(q.isFull).toBe(true);
  expect(q.enqueue(40)).toBe(false);
  expect(q.droppedCount).toBe(1);
  expect(q.snapshot()).toEqual([10, 20, 30]);

  expect(q.dequeue()).toBe(10);
  expect(q.peek()).toBe(20);
  expect(q.enqueue(40)).toBe(true);
  expect(q.snapshot()).toEqual([20, 30, 40]);
});

// beginner mistake: advancing tail during full-buffer overwrite without advancing head to the new oldest slot
test('advances head alongside tail when overwriting oldest entries on overflow', () => {
  const q = new mod.RingBuffer(3, 'overwrite');
  q.enqueue(1);
  q.enqueue(2);
  q.enqueue(3);
  expect(q.enqueue(4)).toBe(true);
  expect(q.enqueue(5)).toBe(true);
  expect(q.droppedCount).toBe(2);
  expect(q.size).toBe(3);
  expect(q.snapshot()).toEqual([3, 4, 5]);
  expect(q.dequeue()).toBe(3);
  expect(q.dequeue()).toBe(4);
  expect(q.dequeue()).toBe(5);
  expect(q.isEmpty).toBe(true);
});

test('handles alternating wrap around cycles across repeated drains', () => {
  const q = new mod.RingBuffer(2, 'reject');
  for (let round = 0; round < 5; round++) {
    expect(q.enqueue(round * 10)).toBe(true);
    expect(q.enqueue(round * 10 + 1)).toBe(true);
    expect(q.dequeue()).toBe(round * 10);
    expect(q.dequeue()).toBe(round * 10 + 1);
  }
  expect(q.isEmpty).toBe(true);
  expect(q.capacity).toBe(2);
});

test('rejects invalid capacities, policies, and non integer items', () => {
  expect(() => new mod.RingBuffer(0)).toThrow();
  expect(() => new mod.RingBuffer(100_001)).toThrow();
  expect(() => new mod.RingBuffer(4, 'drop-random' as 'reject')).toThrow();
  const q = new mod.RingBuffer(2);
  expect(() => q.enqueue(1.5)).toThrow();
});
