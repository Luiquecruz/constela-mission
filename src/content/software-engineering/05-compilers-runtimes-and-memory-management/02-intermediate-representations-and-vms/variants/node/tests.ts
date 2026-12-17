test('evaluates arithmetic expressions and locals on the stack machine', () => {
  const out = mod.executeStackVm(
    [
      { op: 'PUSH', value: 6 },
      { op: 'STORE', slot: 0 },
      { op: 'LOAD', slot: 0 },
      { op: 'PUSH', value: 4 },
      { op: 'PUSH', value: 2 },
      { op: 'ADD' },
      { op: 'MUL' },
      { op: 'HALT' },
    ],
    { localCount: 2, maxSteps: 100 },
  );

  expect(out).toEqual({
    result: 36,
    steps: 8,
    stackOps: 11,
    maxStackDepth: 3,
    locals: [6, 0],
  });
});

// beginner mistake: popping stack operands in reversed order for subtraction
test('preserves operand order for subtraction on the stack machine', () => {
  const out = mod.executeStackVm(
    [
      { op: 'PUSH', value: 20 },
      { op: 'PUSH', value: 5 },
      { op: 'SUB' },
      { op: 'HALT' },
    ],
    { localCount: 1, maxSteps: 50 },
  );

  expect(out.result).toBe(15);
  expect(out.steps).toBe(4);
});

test('runs counted loops on the register machine with fewer dispatch steps', () => {
  const stackLoop = mod.executeStackVm(
    [
      { op: 'PUSH', value: 0 },
      { op: 'STORE', slot: 0 },
      { op: 'PUSH', value: 4 },
      { op: 'STORE', slot: 1 },
      { op: 'PUSH', value: 1 },
      { op: 'STORE', slot: 2 },
      { op: 'LOAD', slot: 1 },
      { op: 'JZ', target: 17 },
      { op: 'LOAD', slot: 0 },
      { op: 'LOAD', slot: 1 },
      { op: 'ADD' },
      { op: 'STORE', slot: 0 },
      { op: 'LOAD', slot: 1 },
      { op: 'LOAD', slot: 2 },
      { op: 'SUB' },
      { op: 'STORE', slot: 1 },
      { op: 'JMP', target: 6 },
      { op: 'LOAD', slot: 0 },
      { op: 'HALT' },
    ],
    { localCount: 3, maxSteps: 200 },
  );

  const regLoop = mod.executeRegisterVm(
    [
      { op: 'MOVI', dst: 0, value: 0 },
      { op: 'MOVI', dst: 1, value: 4 },
      { op: 'MOVI', dst: 2, value: 1 },
      { op: 'JZ', reg: 1, target: 7 },
      { op: 'ADD', dst: 0, src1: 0, src2: 1 },
      { op: 'SUB', dst: 1, src1: 1, src2: 2 },
      { op: 'JMP', target: 3 },
      { op: 'HALT', reg: 0 },
    ],
    { registerCount: 4, maxSteps: 200 },
  );

  expect(stackLoop.result).toBe(10);
  expect(regLoop.result).toBe(10);
  expect(regLoop.steps).toBe(21);
  expect(regLoop.steps).toBeLessThan(stackLoop.steps);
  expect(regLoop.registerWrites).toBe(11);
});

test('rejects stack underflow, bad register indexes, and step limit overruns', () => {
  expect(() => mod.executeStackVm([{ op: 'ADD' }, { op: 'HALT' }], { localCount: 1, maxSteps: 10 })).toThrow();
  expect(() =>
    mod.executeStackVm([{ op: 'JMP', target: 0 }], { localCount: 1, maxSteps: 5 }),
  ).toThrow();
  expect(() =>
    mod.executeRegisterVm([{ op: 'MOVI', dst: 4, value: 1 }, { op: 'HALT' }], {
      registerCount: 2,
      maxSteps: 10,
    }),
  ).toThrow();
  expect(() =>
    mod.executeRegisterVm([{ op: 'MOVI', dst: 0, value: 1 }], { registerCount: 2, maxSteps: 10 }),
  ).toThrow();
});
