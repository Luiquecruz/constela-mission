test("encodes negative and positive values in two's complement", () => {
  expect(mod.toTwosComplement(5, 4)).toBe('0101');
  expect(mod.toTwosComplement(-1, 8)).toBe('11111111');
  expect(mod.toTwosComplement(-128, 8)).toBe('10000000');
  expect(mod.toTwosComplement(-2147483648, 32)).toBe('10000000000000000000000000000000');
});

test('decodes signed bit strings including the minimum value', () => {
  expect(mod.fromTwosComplement('01111111')).toBe(127);
  expect(mod.fromTwosComplement('11111111')).toBe(-1);
  expect(mod.fromTwosComplement('10000000')).toBe(-128);
  expect(mod.fromTwosComplement('10000000000000000000000000000000')).toBe(-2147483648);
});

test('rejects values outside the signed bit width', () => {
  expect(() => mod.toTwosComplement(128, 8)).toThrow();
  expect(() => mod.toTwosComplement(-129, 8)).toThrow();
  expect(() => mod.toTwosComplement(0, 1)).toThrow();
  expect(() => mod.toTwosComplement(0, 33)).toThrow();
  expect(() => mod.fromTwosComplement('1')).toThrow();
  expect(() => mod.fromTwosComplement('0102')).toThrow();
  expect(() => mod.wrappingAddSigned(128, 0, 8)).toThrow();
});

// beginner mistake: assuming signed integers widen instead of wrapping modulo 2^bits
test('flags signed overflow when two positive integers wrap negative', () => {
  expect(mod.wrappingAddSigned(120, 20, 8)).toEqual({ result: -116, overflow: true });
  expect(mod.wrappingAddSigned(-128, -1, 8)).toEqual({ result: 127, overflow: true });
  expect(mod.wrappingAddSigned(100, -50, 8)).toEqual({ result: 50, overflow: false });
  expect(mod.wrappingAddSigned(2147483647, 1, 32)).toEqual({ result: -2147483648, overflow: true });
});

test('detects floating-point drift on decimal ledger sums', () => {
  expect(mod.auditFloatLedger([100, 250, 500])).toEqual({ exactCents: 850, hasDrift: false });
  const noisyLedger = Array.from({ length: 10_000 }, () => 19);
  expect(mod.auditFloatLedger(noisyLedger)).toEqual({ exactCents: 190_000, hasDrift: true });
  expect(() => mod.auditFloatLedger([1.5])).toThrow();
  expect(() => mod.auditFloatLedger([Number.MAX_SAFE_INTEGER, 1])).toThrow();
});
