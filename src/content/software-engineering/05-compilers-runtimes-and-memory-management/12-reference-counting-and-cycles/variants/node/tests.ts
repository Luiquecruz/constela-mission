test('reclaims objects immediately when their reference count reaches zero', () => {
  const heap = new mod.RefCountHeap();
  heap.allocate('req', 120);
  heap.allocate('buf', 256);
  heap.addEdge('req', 'buf');

  // Releasing buf's root leaves refCount=1 via req -> buf.
  expect(heap.releaseRoot('buf')).toBe(0);
  expect(heap.stats().liveCount).toBe(2);

  // Removing edge req -> buf immediately reclaims buf.
  expect(heap.removeEdge('req', 'buf')).toBe(1);
  expect(heap.stats().liveCount).toBe(1);
  expect(heap.stats().liveBytes).toBe(120);
});

// beginner mistake: forgetting to decrement outgoing child counts when an object is reclaimed
test('cascades reclamation through outgoing children when a parent dies', () => {
  const heap = new mod.RefCountHeap();
  heap.allocate('root', 64);
  heap.allocate('child', 128);
  heap.allocate('grandchild', 256);

  heap.addEdge('root', 'child');
  heap.addEdge('child', 'grandchild');
  expect(heap.releaseRoot('child')).toBe(0);
  expect(heap.releaseRoot('grandchild')).toBe(0);

  expect(heap.releaseRoot('root')).toBe(3);
  expect(heap.stats()).toEqual({
    liveCount: 0,
    reclaimedCount: 3,
    liveBytes: 0,
    leakedCycleIds: [],
    leakedBytes: 0,
  });
});

test('retains unreachable circular graphs and reports them as leaked cycles', () => {
  const heap = new mod.RefCountHeap();
  heap.allocate('nodeB', 200);
  heap.allocate('nodeA', 100);
  heap.allocate('active', 50);

  heap.addEdge('nodeA', 'nodeB');
  heap.addEdge('nodeB', 'nodeA');

  expect(heap.releaseRoot('nodeA')).toBe(0);
  expect(heap.releaseRoot('nodeB')).toBe(0);

  expect(heap.detectLeakedCycles()).toEqual(['nodeA', 'nodeB']);
  expect(heap.stats()).toEqual({
    liveCount: 3,
    reclaimedCount: 0,
    liveBytes: 350,
    leakedCycleIds: ['nodeA', 'nodeB'],
    leakedBytes: 300,
  });
});

test('rejects duplicate object ids, unknown references, and double root release', () => {
  const heap = new mod.RefCountHeap();
  heap.allocate('a', 32);
  expect(() => heap.allocate('a', 32)).toThrow();
  expect(() => heap.allocate('bad', 0)).toThrow();
  expect(() => heap.addEdge('a', 'missing')).toThrow();
  expect(() => heap.removeEdge('a', 'a')).toThrow();

  heap.allocate('b', 16);
  heap.addEdge('a', 'b');
  heap.releaseRoot('b');
  expect(() => heap.releaseRoot('b')).toThrow();
});
