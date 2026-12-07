test('splits addresses into tag, set index, and block offset', () => {
  const config = { cacheSizeBytes: 512, lineSizeBytes: 64, ways: 2 };
  expect(mod.decodeCacheAddress(0, config)).toEqual({ tag: 0, setIndex: 0, offset: 0, setCount: 4 });
  expect(mod.decodeCacheAddress(64 + 13, config)).toEqual({ tag: 0, setIndex: 1, offset: 13, setCount: 4 });
  expect(mod.decodeCacheAddress(256 + 64 + 5, config)).toEqual({ tag: 1, setIndex: 1, offset: 5, setCount: 4 });
});

test('reduces set index to zero for a fully associative cache', () => {
  const config = { cacheSizeBytes: 256, lineSizeBytes: 64, ways: 4 };
  expect(mod.decodeCacheAddress(0, config)).toEqual({ tag: 0, setIndex: 0, offset: 0, setCount: 1 });
  expect(mod.decodeCacheAddress(1024 + 19, config)).toEqual({ tag: 16, setIndex: 0, offset: 19, setCount: 1 });
});

test('identifies set conflicts when distinct tags exceed associativity', () => {
  const config = { cacheSizeBytes: 512, lineSizeBytes: 64, ways: 2 };
  const report = mod.detectSetConflicts([0, 256, 512, 64, 320], config);
  expect(report).toEqual({ maxOccupancy: 3, conflictingSets: [0] });
});

// beginner mistake: counting total accesses per set instead of distinct tags, falsely flagging repeated hits as conflicts
test('ignores duplicate accesses to the same tag when counting conflicts', () => {
  const config = { cacheSizeBytes: 512, lineSizeBytes: 64, ways: 2 };
  const report = mod.detectSetConflicts([0, 4, 8, 256, 260, 0, 264], config);
  expect(report).toEqual({ maxOccupancy: 2, conflictingSets: [] });
  expect(mod.detectSetConflicts([], config)).toEqual({ maxOccupancy: 0, conflictingSets: [] });
});

test('rejects non-power-of-two geometry and negative addresses', () => {
  const valid = { cacheSizeBytes: 512, lineSizeBytes: 64, ways: 2 };
  expect(() => mod.decodeCacheAddress(-1, valid)).toThrow();
  expect(() => mod.decodeCacheAddress(0, { cacheSizeBytes: 384, lineSizeBytes: 64, ways: 2 })).toThrow();
  expect(() => mod.decodeCacheAddress(0, { cacheSizeBytes: 128, lineSizeBytes: 64, ways: 4 })).toThrow();
  expect(() => mod.detectSetConflicts(new Array(1) as number[], valid)).toThrow();
});
