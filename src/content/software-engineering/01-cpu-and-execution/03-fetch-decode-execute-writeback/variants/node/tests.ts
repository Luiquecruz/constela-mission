test('loads immediate values and computes arithmetic in registers', () => {
  const result = mod.executeProgram(
    [
      { opcode: 'LOAD', dst: 'R0', value: 12 },
      { opcode: 'LOAD', dst: 'R1', value: 5 },
      { opcode: 'ADD', dst: 'R2', srcA: 'R0', srcB: 'R1' },
      { opcode: 'SUB', dst: 'R3', srcA: 'R0', srcB: 'R1' },
      { opcode: 'HALT' },
    ],
    10,
  );
  expect(result.registers).toEqual({ R0: 12, R1: 5, R2: 17, R3: 7 });
  expect(result.cycles).toBe(5);
});

test('runs a countdown loop until the zero jump terminates it', () => {
  const result = mod.executeProgram(
    [
      { opcode: 'LOAD', dst: 'R0', value: 3 },
      { opcode: 'LOAD', dst: 'R1', value: 1 },
      { opcode: 'LOAD', dst: 'R2', value: 0 },
      { opcode: 'JZ', srcA: 'R0', target: 7 },
      { opcode: 'ADD', dst: 'R2', srcA: 'R2', srcB: 'R1' },
      { opcode: 'SUB', dst: 'R0', srcA: 'R0', srcB: 'R1' },
      { opcode: 'JZ', srcA: 'R3', target: 3 },
      { opcode: 'HALT' },
    ],
    50,
  );
  expect(result.registers).toEqual({ R0: 0, R1: 1, R2: 3, R3: 0 });
  expect(result.cycles).toBe(17);
});

// beginner mistake: jumping unconditionally instead of checking whether the source register equals zero
test('branches to the target address only when the source register is zero', () => {
  const notZero = mod.executeProgram(
    [
      { opcode: 'LOAD', dst: 'R0', value: 5 },
      { opcode: 'JZ', srcA: 'R0', target: 4 },
      { opcode: 'LOAD', dst: 'R1', value: 42 },
      { opcode: 'HALT' },
      { opcode: 'LOAD', dst: 'R1', value: 99 },
      { opcode: 'HALT' },
    ],
    10,
  );
  expect(notZero.registers.R1).toBe(42);
  expect(notZero.cycles).toBe(4);

  const isZero = mod.executeProgram(
    [
      { opcode: 'LOAD', dst: 'R0', value: 0 },
      { opcode: 'JZ', srcA: 'R0', target: 4 },
      { opcode: 'LOAD', dst: 'R1', value: 42 },
      { opcode: 'HALT' },
      { opcode: 'LOAD', dst: 'R1', value: 99 },
      { opcode: 'HALT' },
    ],
    10,
  );
  expect(isZero.registers.R1).toBe(99);
  expect(isZero.cycles).toBe(4);
});

test('records the program counter trace for every executed cycle', () => {
  const result = mod.executeProgram(
    [
      { opcode: 'LOAD', dst: 'R0', value: 0 },
      { opcode: 'JZ', srcA: 'R0', target: 3 },
      { opcode: 'LOAD', dst: 'R1', value: 1 },
      { opcode: 'HALT' },
    ],
    10,
  );
  expect(result.trace).toEqual([
    { pc: 0, opcode: 'LOAD' },
    { pc: 1, opcode: 'JZ' },
    { pc: 3, opcode: 'HALT' },
  ]);
  expect(result.cycles).toBe(3);

  const fallsOffEnd = mod.executeProgram([{ opcode: 'LOAD', dst: 'R0', value: 7 }], 5);
  expect(fallsOffEnd.registers.R0).toBe(7);
  expect(fallsOffEnd.trace).toEqual([{ pc: 0, opcode: 'LOAD' }]);
});

test('stops with an error when execution exceeds the cycle limit', () => {
  expect(() =>
    mod.executeProgram(
      [
        { opcode: 'LOAD', dst: 'R0', value: 0 },
        { opcode: 'JZ', srcA: 'R0', target: 0 },
      ],
      4,
    ),
  ).toThrow();
  expect(() => mod.executeProgram([{ opcode: 'MUL', dst: 'R0', srcA: 'R1', srcB: 'R2' }], 5)).toThrow();
  expect(() => mod.executeProgram([{ opcode: 'LOAD', dst: 'R9', value: 1 }], 5)).toThrow();
  expect(() => mod.executeProgram([{ opcode: 'JZ', srcA: 'R0', target: 9 }], 5)).toThrow();
});
