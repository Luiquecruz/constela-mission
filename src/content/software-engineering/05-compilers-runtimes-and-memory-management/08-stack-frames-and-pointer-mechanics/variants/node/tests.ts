test('grows stack downward with aligned frame pointers and restores previous state on pop', () => {
  const stack = new mod.CallStackMachine(4096, 256, 16);
  const f1 = stack.pushFrame('main', 8, 1000);
  expect(f1).toEqual({
    functionName: 'main',
    localsBytes: 8,
    returnAddress: 1000,
    frameSizeBytes: 32,
    savedFp: 4096,
    framePointer: 4080,
    stackPointer: 4064,
  });

  const f2 = stack.pushFrame('helper', 0, 1044);
  expect(f2.savedFp).toBe(4080);
  expect(f2.framePointer).toBe(4048);
  expect(f2.stackPointer).toBe(4048);
  expect(f2.frameSizeBytes).toBe(16);

  expect(stack.popFrame()).toEqual(f2);
  expect(stack.snapshot().stackPointer).toBe(4064);
  expect(stack.snapshot().framePointer).toBe(4080);

  expect(stack.popFrame()).toEqual(f1);
  expect(stack.snapshot().stackPointer).toBe(4096);
  expect(stack.snapshot().framePointer).toBe(4096);
  expect(stack.snapshot().depth).toBe(0);
});

// beginner mistake: forgetting to align frame size up to the stack alignment boundary
test('rounds each frame up to stack alignment and tracks peak stack bytes', () => {
  const stack = new mod.CallStackMachine(8192, 512, 16);
  stack.pushFrame('small', 5, 200);
  stack.pushFrame('tiny', 1, 240);

  const mid = stack.snapshot();
  expect(mid.usedBytes).toBe(64);
  expect(mid.peakUsedBytes).toBe(64);
  expect(mid.peakDepth).toBe(2);

  stack.popFrame();
  const afterPop = stack.snapshot();
  expect(afterPop.usedBytes).toBe(32);
  expect(afterPop.peakUsedBytes).toBe(64);
  expect(afterPop.peakDepth).toBe(2);
});

test('leaves stack state intact when a push exceeds the stack byte limit', () => {
  const stack = new mod.CallStackMachine(1024, 64, 16);
  stack.pushFrame('outer', 16, 100);
  const before = stack.snapshot();

  expect(() => stack.pushFrame('tooDeep', 32, 140)).toThrow();
  expect(stack.snapshot()).toEqual(before);
});

test('rejects invalid stack configurations, underflow pops, and invalid frame arguments', () => {
  expect(() => new mod.CallStackMachine(1000, 64, 12)).toThrow();
  expect(() => new mod.CallStackMachine(32, 64, 16)).toThrow();

  const stack = new mod.CallStackMachine(1024, 64, 16);
  expect(() => stack.popFrame()).toThrow();
  expect(() => stack.pushFrame('   ', 0, 10)).toThrow();
  expect(() => stack.pushFrame('fn', -1, 10)).toThrow();
});
