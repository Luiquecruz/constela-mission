test('guarantees zero false negatives for every inserted key', () => {
  const { bitCount, hashCount } = mod.optimalBloomParams(200, 0.01);
  const filter = new mod.BloomFilter(bitCount, hashCount);
  expect(filter.fillRatio()).toBe(0);
  expect(filter.estimatedFalsePositiveRate()).toBe(0);

  for (let i = 0; i < 100; i++) {
    filter.add(`session:${i}`);
  }
  for (let i = 0; i < 100; i++) {
    expect(filter.mightContain(`session:${i}`)).toBe(true);
  }
  expect(filter.fillRatio()).toBeGreaterThan(0);
  expect(filter.fillRatio()).toBeLessThan(0.6);
});

// beginner mistake: returning true when any single hash bit matches instead of requiring all hash bits
test('requires all hash probe bits to match before reporting possible presence', () => {
  const filter = new mod.BloomFilter(64, 4);
  filter.add('user:1');
  filter.add('user:2');
  filter.add('user:3');

  expect(filter.mightContain('user:1')).toBe(true);
  expect(filter.mightContain('probe:3')).toBe(false);
});

test('computes optimal sizing parameters and false positive estimates', () => {
  expect(mod.optimalBloomParams(1000, 0.01)).toEqual({ bitCount: 9586, hashCount: 7 });

  const filter = new mod.BloomFilter(1000, 7);
  for (let i = 0; i < 100; i++) {
    filter.add(`k:${i}`);
  }
  const expectedFp = Math.pow(1 - Math.exp((-7 * 100) / 1000), 7);
  expect(filter.estimatedFalsePositiveRate()).toBeCloseTo(expectedFp, 9);
});

test('rejects invalid bit sizes, hash counts, target rates, and non string keys', () => {
  expect(() => new mod.BloomFilter(4, 3)).toThrow();
  expect(() => new mod.BloomFilter(64, 0)).toThrow();
  expect(() => new mod.BloomFilter(64, 17)).toThrow();
  expect(() => mod.optimalBloomParams(0, 0.01)).toThrow();
  expect(() => mod.optimalBloomParams(100, 1)).toThrow();
  const filter = new mod.BloomFilter(64, 3);
  expect(() => filter.add(123 as unknown as string)).toThrow();
  expect(() => filter.mightContain(null as unknown as string)).toThrow();
});
