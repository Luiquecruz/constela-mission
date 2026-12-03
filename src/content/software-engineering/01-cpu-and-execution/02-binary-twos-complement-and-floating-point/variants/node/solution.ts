function signedBounds(bits: number): { min: number; max: number; half: number; modulus: number } {
  if (!Number.isInteger(bits) || bits < 2 || bits > 32) {
    throw new RangeError(`bits must be an integer between 2 and 32, got ${bits}`);
  }
  const half = 2 ** (bits - 1);
  return { min: -half, max: half - 1, half, modulus: half * 2 };
}

function assertSignedInRange(value: number, min: number, max: number, name: string): void {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${name} (${value}) is outside [${min}, ${max}]`);
  }
}

export function toTwosComplement(value: number, bits: number): string {
  const { min, max, modulus } = signedBounds(bits);
  assertSignedInRange(value, min, max, 'value');
  const unsigned = value < 0 ? modulus + value : value;
  return unsigned.toString(2).padStart(bits, '0');
}

export function fromTwosComplement(bitString: string): number {
  if (typeof bitString !== 'string' || bitString.length < 2 || bitString.length > 32 || !/^[01]+$/.test(bitString)) {
    throw new RangeError('bitString must be 2 to 32 binary digits');
  }
  const { modulus } = signedBounds(bitString.length);
  const raw = Number.parseInt(bitString, 2);
  return bitString[0] === '1' ? raw - modulus : raw;
}

export function wrappingAddSigned(a: number, b: number, bits: number): { result: number; overflow: boolean } {
  const { min, max, half, modulus } = signedBounds(bits);
  assertSignedInRange(a, min, max, 'a');
  assertSignedInRange(b, min, max, 'b');
  const wrapped = (((a + b) % modulus) + modulus) % modulus;
  const result = wrapped >= half ? wrapped - modulus : wrapped;
  const overflow = (a >= 0 && b >= 0 && result < 0) || (a < 0 && b < 0 && result >= 0);
  return { result, overflow };
}

export function auditFloatLedger(centsList: number[]): { exactCents: number; hasDrift: boolean } {
  let exactCents = 0;
  let naive = 0;
  for (const cents of centsList) {
    if (!Number.isSafeInteger(cents)) {
      throw new RangeError(`cents entry must be a safe integer, got ${cents}`);
    }
    exactCents += cents;
    if (!Number.isSafeInteger(exactCents)) {
      throw new RangeError(`exactCents (${exactCents}) exceeds safe integer precision`);
    }
    naive += cents / 100;
  }
  const hasDrift = Math.abs(naive * 100 - exactCents) > 1e-9;
  return { exactCents, hasDrift };
}

console.log(toTwosComplement(-5, 8));
console.log(wrappingAddSigned(120, 20, 8));
console.log(auditFloatLedger([100, 250, 500]));
