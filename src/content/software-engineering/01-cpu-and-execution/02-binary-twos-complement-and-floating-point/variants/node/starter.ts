export function toTwosComplement(value: number, bits: number): string {
  // TODO: validate bits (2..32) and signed range, then encode negative values in two's complement
  return Math.max(0, value).toString(2).padStart(bits, '0');
}

export function fromTwosComplement(bitString: string): number {
  // TODO: validate bitString (length 2..32, only '0' and '1') and subtract 2^bits when sign bit is '1'
  return Number.parseInt(bitString, 2);
}

export function wrappingAddSigned(a: number, b: number, bits: number): { result: number; overflow: boolean } {
  // TODO: wrap (a + b) modulo 2^bits into signed [min, max] and detect same-sign overflow
  void bits;
  return { result: a + b, overflow: false };
}

export function auditFloatLedger(centsList: number[]): { exactCents: number; hasDrift: boolean } {
  // TODO: compute exactCents and compare against sequential naive += cents / 100 sum
  const exactCents = centsList.reduce((acc, cents) => acc + cents, 0);
  return { exactCents, hasDrift: false };
}

console.log(toTwosComplement(-5, 8));
console.log(wrappingAddSigned(120, 20, 8));
console.log(auditFloatLedger([100, 250, 500]));
