test('validates nested delimiters and detects mismatches and unclosed frames', () => {
  expect(mod.validateDelimiters('fn(arr[0], {ok: [1, 2]})')).toEqual({
    valid: true,
    errorIndex: null,
    maxDepth: 3,
  });

  expect(mod.validateDelimiters('([)]')).toEqual({
    valid: false,
    errorIndex: 2,
    maxDepth: 2,
  });

  expect(mod.validateDelimiters(')[]')).toEqual({
    valid: false,
    errorIndex: 0,
    maxDepth: 0,
  });

  expect(mod.validateDelimiters('({}')).toEqual({
    valid: false,
    errorIndex: 3,
    maxDepth: 2,
  });
});

// beginner mistake: keeping stale redo entries after a new apply executes following an undo
test('clears redo branch when applying a new mutation after undo', () => {
  const result = mod.runUndoRedoHistory(
    [
      { type: 'apply', label: 'insert-header' },
      { type: 'apply', label: 'add-button' },
      { type: 'undo' },
      { type: 'apply', label: 'add-table' },
      { type: 'redo' },
    ],
    5,
  );

  expect(result).toEqual({
    applied: ['insert-header', 'add-table'],
    redoCount: 0,
    evictedCount: 0,
  });
});

test('supports undo redo navigation and evicts oldest frames past max depth', () => {
  const result = mod.runUndoRedoHistory(
    [
      { type: 'apply', label: 'c1' },
      { type: 'apply', label: 'c2' },
      { type: 'apply', label: 'c3' },
      { type: 'apply', label: 'c4' },
      { type: 'undo' },
      { type: 'undo' },
      { type: 'redo' },
    ],
    3,
  );

  expect(result).toEqual({
    applied: ['c2', 'c3'],
    redoCount: 1,
    evictedCount: 1,
  });
});

test('rejects invalid command payloads, sparse arrays, and invalid max depths', () => {
  expect(() => mod.validateDelimiters(123 as unknown as string)).toThrow();
  expect(() => mod.runUndoRedoHistory([], 0)).toThrow();
  expect(() => mod.runUndoRedoHistory(new Array(1) as never[], 2)).toThrow();
  expect(() => mod.runUndoRedoHistory([{ type: 'bogus' } as never], 2)).toThrow();
});
