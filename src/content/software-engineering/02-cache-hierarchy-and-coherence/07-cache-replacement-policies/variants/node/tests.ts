test('records cold misses until the set fills without evictions', () => {
  expect(mod.simulateSetReplacement([1, 2, 3], 4, 'lru')).toEqual({
    hits: 0,
    misses: 3,
    evictions: 0,
    residentTags: [1, 2, 3],
  });
  expect(mod.simulateSetReplacement([], 2, 'fifo')).toEqual({
    hits: 0,
    misses: 0,
    evictions: 0,
    residentTags: [],
  });
});

test('evicts the oldest inserted line under first-in first-out', () => {
  expect(mod.simulateSetReplacement([1, 2, 3], 2, 'fifo')).toEqual({
    hits: 0,
    misses: 3,
    evictions: 1,
    residentTags: [2, 3],
  });
});

// beginner mistake: leaving recency unchanged on LRU hits, causing recently used tags to be evicted like FIFO
test('refreshes recency on hits under least-recently-used', () => {
  expect(mod.simulateSetReplacement([10, 20, 10, 30], 2, 'lru')).toEqual({
    hits: 1,
    misses: 3,
    evictions: 1,
    residentTags: [10, 30],
  });
});

test('preserves insertion order on hits under first-in first-out', () => {
  expect(mod.simulateSetReplacement([10, 20, 10, 30], 2, 'fifo')).toEqual({
    hits: 1,
    misses: 3,
    evictions: 1,
    residentTags: [20, 30],
  });
});

test('rejects unknown policies and invalid way counts', () => {
  expect(() => mod.simulateSetReplacement([1], 0, 'lru')).toThrow();
  expect(() => mod.simulateSetReplacement([1], 2, 'lfu' as 'lru')).toThrow();
  expect(() => mod.simulateSetReplacement([-1], 2, 'lru')).toThrow();
  expect(() => mod.simulateSetReplacement(new Array(1) as number[], 2, 'lru')).toThrow();
});
