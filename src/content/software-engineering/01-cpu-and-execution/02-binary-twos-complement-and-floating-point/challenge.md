Implement fixed-width two's complement conversion, wrapping signed addition, and floating-point drift detection for a ledger audit.

```ts
export function toTwosComplement(value: number, bits: number): string
export function fromTwosComplement(bitString: string): number
export function wrappingAddSigned(a: number, b: number, bits: number): { result: number; overflow: boolean }
export function auditFloatLedger(centsList: number[]): { exactCents: number; hasDrift: boolean }
```

Rules for every function:

- **Bit width bounds:** `bits` must be an integer between `2` and `32` inclusive; throw an error otherwise.
- **`toTwosComplement(value, bits)`:** `value` must be an integer in the signed range `[-2^(bits - 1), 2^(bits - 1) - 1]`; throw an error if out of range. Return the exact `bits`-character string of `'0'` and `'1'`.
- **`fromTwosComplement(bitString)`:** `bitString` must have length between `2` and `32` and contain only `'0'` and `'1'`; throw an error otherwise. Decode it as a signed two's complement integer.
- **`wrappingAddSigned(a, b, bits)`:** `a` and `b` must be integers within the signed `bits` range; throw an error otherwise. Add `a + b` modulo `2^bits`, decode the wrapped `bits`-bit signed `result`, and set `overflow` to `true` when two non-negative operands wrap negative or two negative operands wrap non-negative.
- **`auditFloatLedger(centsList)`:** validate that every entry and the running `exactCents` sum are safe integers (`Number.isSafeInteger`, throwing an error if an entry is non-integer or exceeds safe integer precision), compute `exactCents` by summing integer cents, and compute a sequential floating-point dollar sum `naive += cents / 100`. Set `hasDrift` to `Math.abs(naive * 100 - exactCents) > 1e-9`.
