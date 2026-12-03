test('rebalances ascending and descending sequences with single rotations', () => {
  const ll = new mod.AvlTree();
  expect(ll.insert(30)).toEqual({ inserted: true, rotations: [] });
  expect(ll.insert(20)).toEqual({ inserted: true, rotations: [] });
  expect(ll.insert(10)).toEqual({ inserted: true, rotations: ['right'] });
  expect(ll.height()).toBe(2);
  expect(ll.isBalanced()).toBe(true);
  expect(ll.inOrder()).toEqual([10, 20, 30]);

  const rr = new mod.AvlTree();
  for (let i = 1; i <= 15; i++) {
    rr.insert(i);
  }
  expect(rr.size).toBe(15);
  expect(rr.height()).toBe(4);
  expect(rr.isBalanced()).toBe(true);
  expect(rr.inOrder()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
});

// beginner mistake: applying a single rotation to a zig zag imbalance instead of a double rotation
test('applies double rotations to left right and right left imbalances', () => {
  const lr = new mod.AvlTree();
  lr.insert(30);
  lr.insert(10);
  expect(lr.insert(20)).toEqual({ inserted: true, rotations: ['left', 'right'] });
  expect(lr.height()).toBe(2);
  expect(lr.isBalanced()).toBe(true);
  expect(lr.inOrder()).toEqual([10, 20, 30]);

  const rl = new mod.AvlTree();
  rl.insert(10);
  rl.insert(30);
  expect(rl.insert(20)).toEqual({ inserted: true, rotations: ['right', 'left'] });
  expect(rl.height()).toBe(2);
  expect(rl.isBalanced()).toBe(true);
  expect(rl.inOrder()).toEqual([10, 20, 30]);
});

test('ignores duplicate keys and preserves sorted traversal order', () => {
  const tree = new mod.AvlTree();
  expect(tree.height()).toBe(0);
  tree.insert(25);
  tree.insert(15);
  tree.insert(35);
  expect(tree.insert(25)).toEqual({ inserted: false, rotations: [] });
  expect(tree.size).toBe(3);
  expect(tree.contains(15)).toBe(true);
  expect(tree.contains(99)).toBe(false);
});

test('rejects non integer keys during insert and lookup', () => {
  const tree = new mod.AvlTree();
  expect(() => tree.insert(3.14)).toThrow();
  expect(() => tree.insert(Number.NaN)).toThrow();
  expect(() => tree.contains(2.5)).toThrow();
});
