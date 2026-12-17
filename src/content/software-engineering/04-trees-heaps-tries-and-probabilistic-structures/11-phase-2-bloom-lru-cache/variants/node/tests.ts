test('serves hot keys from lru and blocks missing keys at the bloom filter', () => {
  const cache = new mod.BloomLruCache(
    { capacity: 2, bitCount: 512, hashCount: 4 },
    { 'user:1': 'Alice', 'user:2': 'Bob' },
  );

  expect(cache.get('user:1')).toEqual({ found: true, value: 'Alice', source: 'store' });
  expect(cache.get('user:1')).toEqual({ found: true, value: 'Alice', source: 'lru' });
  expect(cache.get('user:missing:999')).toEqual({
    found: false,
    value: null,
    source: 'bloom-reject',
  });

  expect(cache.stats()).toEqual({
    lruSize: 1,
    capacity: 2,
    lruHits: 1,
    bloomRejects: 1,
    storeReads: 1,
    falsePositives: 0,
    evictions: 0,
  });
});

test('evicts least recently used entries and reloads them from store', () => {
  const cache = new mod.BloomLruCache(
    { capacity: 2, bitCount: 512, hashCount: 4 },
    { a: 'alpha', b: 'beta', c: 'gamma' },
  );

  expect(cache.get('a').source).toBe('store');
  expect(cache.get('b').source).toBe('store');
  // Accessing 'a' promotes it to MRU so 'b' becomes the LRU victim.
  expect(cache.get('a').source).toBe('lru');
  expect(cache.get('c').source).toBe('store');

  // 'a' must still be cached while 'b' was evicted and reloads from store.
  expect(cache.get('a')).toEqual({ found: true, value: 'alpha', source: 'lru' });
  expect(cache.get('b')).toEqual({ found: true, value: 'beta', source: 'store' });

  const stats = cache.stats();
  expect(stats.lruSize).toBe(2);
  expect(stats.evictions).toBe(2);
  expect(stats.lruHits).toBe(2);
  expect(stats.storeReads).toBe(4);
});

// beginner mistake: forgetting to register put keys in the bloom filter, causing false negatives after lru eviction
test('registers written keys in the bloom filter so evicted keys still load from store', () => {
  const cache = new mod.BloomLruCache(
    { capacity: 2, bitCount: 512, hashCount: 4 },
    {},
  );

  cache.put('k1', 'v1');
  cache.put('k1', 'v1-updated');
  cache.put('k2', 'v2');
  cache.put('k3', 'v3');

  // Updating 'k1' in place does not evict; inserting 'k3' evicts 'k1'.
  expect(cache.stats().evictions).toBe(1);

  const reloaded = cache.get('k1');
  expect(reloaded).toEqual({ found: true, value: 'v1-updated', source: 'store' });
  expect(cache.stats().bloomRejects).toBe(0);
});

test('reports false positives accurately when bloom bitset saturates and rejects invalid configs', () => {
  const backing: Record<string, string> = {};
  for (let i = 0; i < 60; i++) {
    backing[`seed:${i}`] = `val:${i}`;
  }
  const saturated = new mod.BloomLruCache(
    { capacity: 2, bitCount: 8, hashCount: 1 },
    backing,
  );

  const probe = saturated.get('never:inserted:probe');
  expect(probe).toEqual({
    found: false,
    value: null,
    source: 'false-positive-miss',
  });
  expect(saturated.stats().falsePositives).toBe(1);
  expect(saturated.stats().storeReads).toBe(1);
  expect(saturated.stats().lruSize).toBe(0);

  expect(() => new mod.BloomLruCache({ capacity: 0, bitCount: 64, hashCount: 2 }, {})).toThrow();
  expect(() => new mod.BloomLruCache({ capacity: 2, bitCount: 4, hashCount: 2 }, {})).toThrow();
  expect(() => new mod.BloomLruCache({ capacity: 2, bitCount: 64, hashCount: 0 }, {})).toThrow();
});
