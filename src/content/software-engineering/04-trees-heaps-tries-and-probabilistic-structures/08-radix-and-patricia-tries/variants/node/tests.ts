// beginner mistake: failing to split a compressed edge when keys share only a partial prefix
test('splits compressed edges cleanly on diverging and prefix keys', () => {
  const tree = new mod.RadixTree();
  tree.insert('romane', 'v1');
  expect(tree.stats()).toEqual({ size: 1, nodeCount: 2, compressedEdges: 1 });

  tree.insert('romanus', 'v2');
  tree.insert('rom', 'v3');
  tree.insert('rom', 'v3-updated');

  expect(tree.get('romane')).toEqual({ found: true, value: 'v1' });
  expect(tree.get('romanus')).toEqual({ found: true, value: 'v2' });
  expect(tree.get('rom')).toEqual({ found: true, value: 'v3-updated' });
  expect(tree.get('roma')).toEqual({ found: false, value: null });
  expect(tree.stats().size).toBe(3);
  expect(tree.stats().nodeCount).toBe(5);
});

test('resolves longest matching route prefix accurately', () => {
  const router = new mod.RadixTree();
  router.insert('/api', 'api-root');
  router.insert('/api/v1/users', 'users-v1');
  router.insert('/api/v1/users/profile', 'user-profile');

  expect(router.longestPrefixMatch('/api/v1/users/42')).toEqual({
    matchedKey: '/api/v1/users',
    value: 'users-v1',
  });
  expect(router.longestPrefixMatch('/api/v1/other')).toEqual({
    matchedKey: '/api',
    value: 'api-root',
  });
  expect(router.longestPrefixMatch('/health')).toEqual({
    matchedKey: null,
    value: null,
  });
});

test('merges single child chains back together after deletion', () => {
  const tree = new mod.RadixTree();
  tree.insert('romane', '1');
  tree.insert('romanus', '2');
  expect(tree.stats().nodeCount).toBe(4);

  expect(tree.delete('roman')).toBe(false);
  expect(tree.delete('romanus')).toBe(true);
  expect(tree.stats()).toEqual({ size: 1, nodeCount: 2, compressedEdges: 1 });
  expect(tree.get('romane')).toEqual({ found: true, value: '1' });

  expect(tree.delete('romane')).toBe(true);
  expect(tree.stats()).toEqual({ size: 0, nodeCount: 1, compressedEdges: 0 });
});

test('rejects empty keys and non string inputs', () => {
  const tree = new mod.RadixTree();
  expect(() => tree.insert('', 'v')).toThrow();
  expect(() => tree.insert(123 as unknown as string, 'v')).toThrow();
  expect(() => tree.insert('ok', 123 as unknown as string)).toThrow();
  expect(() => tree.get('')).toThrow();
  expect(() => tree.longestPrefixMatch(null as unknown as string)).toThrow();
  expect(() => tree.delete('')).toThrow();
});
