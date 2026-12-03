test('updates zero and negative flags on arithmetic results', () => {
  const zeroResult = mod.runRegisterMachine(
    [
      { opcode: 'MOV', dst: 'R0', value: 5 },
      { opcode: 'MOV', dst: 'R1', value: 5 },
      { opcode: 'SUB', dst: 'R2', srcA: 'R0', srcB: 'R1' },
      { opcode: 'HALT' },
    ],
    10,
  );
  expect(zeroResult.registers.R2).toBe(0);
  expect(zeroResult.flags).toEqual({ zero: true, negative: false, carry: false, overflow: false });
  expect(zeroResult.steps).toBe(4);

  const negResult = mod.runRegisterMachine(
    [
      { opcode: 'MOV', dst: 'R0', value: 3 },
      { opcode: 'MOV', dst: 'R1', value: 8 },
      { opcode: 'SUB', dst: 'R2', srcA: 'R0', srcB: 'R1' },
      { opcode: 'MOV', dst: 'R3', value: 250 },
    ],
    10,
  );
  expect(negResult.registers.R2).toBe(-5);
  expect(negResult.registers.R3).toBe(-6);
  expect(negResult.flags).toEqual({ zero: false, negative: true, carry: true, overflow: false });
});

test('sets carry and overflow flags independently on eight-bit wraparound', () => {
  const carryOnly = mod.runRegisterMachine(
    [
      { opcode: 'MOV', dst: 'R0', value: -1 },
      { opcode: 'MOV', dst: 'R1', value: 2 },
      { opcode: 'ADD', dst: 'R2', srcA: 'R0', srcB: 'R1' },
    ],
    10,
  );
  expect(carryOnly.registers.R2).toBe(1);
  expect(carryOnly.flags).toEqual({ zero: false, negative: false, carry: true, overflow: false });

  const overflowOnly = mod.runRegisterMachine(
    [
      { opcode: 'MOV', dst: 'R0', value: 100 },
      { opcode: 'MOV', dst: 'R1', value: 50 },
      { opcode: 'ADD', dst: 'R2', srcA: 'R0', srcB: 'R1' },
    ],
    10,
  );
  expect(overflowOnly.registers.R2).toBe(-106);
  expect(overflowOnly.flags).toEqual({ zero: false, negative: true, carry: false, overflow: true });

  const bothFlags = mod.runRegisterMachine(
    [
      { opcode: 'MOV', dst: 'R0', value: -100 },
      { opcode: 'MOV', dst: 'R1', value: -50 },
      { opcode: 'ADD', dst: 'R2', srcA: 'R0', srcB: 'R1' },
    ],
    10,
  );
  expect(bothFlags.registers.R2).toBe(106);
  expect(bothFlags.flags).toEqual({ zero: false, negative: false, carry: true, overflow: true });
});

test('compares operands without mutating destination registers', () => {
  const equalBranch = mod.runRegisterMachine(
    [
      { opcode: 'MOV', dst: 'R0', value: 7 },
      { opcode: 'MOV', dst: 'R1', value: 7 },
      { opcode: 'CMP', srcA: 'R0', srcB: 'R1' },
      { opcode: 'JEQ', target: 5 },
      { opcode: 'MOV', dst: 'R2', value: 99 },
      { opcode: 'HALT' },
    ],
    10,
  );
  expect(equalBranch.registers).toEqual({ R0: 7, R1: 7, R2: 0, R3: 0 });
  expect(equalBranch.flags.zero).toBe(true);
  expect(equalBranch.steps).toBe(5);
});

// beginner mistake: testing negative alone instead of negative !== overflow for signed less-than
test('branches accurately on signed less-than even when subtraction overflows', () => {
  const negLessThanPos = mod.runRegisterMachine(
    [
      { opcode: 'MOV', dst: 'R0', value: -100 },
      { opcode: 'MOV', dst: 'R1', value: 50 },
      { opcode: 'CMP', srcA: 'R0', srcB: 'R1' },
      { opcode: 'JLT', target: 6 },
      { opcode: 'MOV', dst: 'R2', value: 99 },
      { opcode: 'HALT' },
      { opcode: 'MOV', dst: 'R2', value: 1 },
      { opcode: 'HALT' },
    ],
    20,
  );
  expect(negLessThanPos.registers.R2).toBe(1);
  expect(negLessThanPos.flags).toEqual({ zero: false, negative: false, carry: false, overflow: true });

  const posNotLessThanNeg = mod.runRegisterMachine(
    [
      { opcode: 'MOV', dst: 'R0', value: 100 },
      { opcode: 'MOV', dst: 'R1', value: -50 },
      { opcode: 'CMP', srcA: 'R0', srcB: 'R1' },
      { opcode: 'JLT', target: 6 },
      { opcode: 'MOV', dst: 'R2', value: 99 },
      { opcode: 'HALT' },
      { opcode: 'MOV', dst: 'R2', value: 1 },
      { opcode: 'HALT' },
    ],
    20,
  );
  expect(posNotLessThanNeg.registers.R2).toBe(99);
  expect(posNotLessThanNeg.flags).toEqual({ zero: false, negative: true, carry: true, overflow: true });
});

test('stops with an error when the step budget is exceeded', () => {
  expect(() =>
    mod.runRegisterMachine(
      [
        { opcode: 'MOV', dst: 'R0', value: 1 },
        { opcode: 'CMP', srcA: 'R0', srcB: 'R0' },
        { opcode: 'JEQ', target: 1 },
      ],
      4,
    ),
  ).toThrow();
  expect(() => mod.runRegisterMachine([{ opcode: 'NOP' }], 5)).toThrow();
  expect(() => mod.runRegisterMachine([{ opcode: 'MOV', dst: 'R4', value: 1 }], 5)).toThrow();
  expect(() => mod.runRegisterMachine([{ opcode: 'JEQ', target: 99 }], 5)).toThrow();
});
