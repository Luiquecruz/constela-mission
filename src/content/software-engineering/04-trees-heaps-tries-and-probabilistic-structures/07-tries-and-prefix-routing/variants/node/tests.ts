// beginner mistake: treating any existing prefix path as a complete word without checking the terminal marker
test('distinguishes exact word matches from shared prefixes', () => {
  const trie = new mod.PrefixTrie();
  expect(trie.startsWith('')).toBe(false);

  trie.insert('application', 'svc-app');
  expect(trie.startsWith('app')).toBe(true);
  expect(trie.search('app')).toEqual({ found: false, value: null });
  expect(trie.search('application')).toEqual({ found: true, value: 'svc-app' });

  trie.insert('app', 'short-app');
  trie.insert('app', 'updated-app');
  expect(trie.size).toBe(2);
  expect(trie.search('app')).toEqual({ found: true, value: 'updated-app' });
});

test('returns lexicographically ordered autocomplete matches up to limit', () => {
  const trie = new mod.PrefixTrie();
  trie.insert('route/users', '1');
  trie.insert('route/auth', '2');
  trie.insert('route/billing', '3');
  trie.insert('route/admin', '4');
  trie.insert('health', '5');

  expect(trie.autocomplete('route/', 2)).toEqual(['route/admin', 'route/auth']);
  expect(trie.autocomplete('route/', 10)).toEqual([
    'route/admin',
    'route/auth',
    'route/billing',
    'route/users',
  ]);
  expect(trie.autocomplete('missing', 5)).toEqual([]);
  expect(trie.autocomplete('route/', 0)).toEqual([]);
});

test('prunes orphaned trie nodes after deleting keys cleanly', () => {
  const trie = new mod.PrefixTrie();
  trie.insert('car', 'v1');
  trie.insert('card', 'v2');
  expect(trie.nodeCount).toBe(5);

  expect(trie.delete('ca')).toBe(false);
  expect(trie.delete('card')).toBe(true);
  expect(trie.size).toBe(1);
  expect(trie.nodeCount).toBe(4);
  expect(trie.search('card')).toEqual({ found: false, value: null });
  expect(trie.search('car')).toEqual({ found: true, value: 'v1' });

  expect(trie.delete('car')).toBe(true);
  expect(trie.size).toBe(0);
  expect(trie.nodeCount).toBe(1);
  expect(trie.startsWith('c')).toBe(false);
});

test('rejects empty keys, invalid limits, and non string inputs', () => {
  const trie = new mod.PrefixTrie();
  expect(() => trie.insert('', 'v')).toThrow();
  expect(() => trie.insert(123 as unknown as string, 'v')).toThrow();
  expect(() => trie.insert('ok', 123 as unknown as string)).toThrow();
  expect(() => trie.search('')).toThrow();
  expect(() => trie.autocomplete('a', -1)).toThrow();
  expect(() => trie.delete('')).toThrow();
});
