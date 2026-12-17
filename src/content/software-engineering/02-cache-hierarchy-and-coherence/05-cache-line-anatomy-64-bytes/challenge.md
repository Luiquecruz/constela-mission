Implement three helpers modeling cache-line alignment and transfer coalescing in TypeScript:

1. `cacheLineIndex(byteAddress: number, lineSizeBytes = 64): number`
   - Returns the zero-based aligned cache line index (`Math.floor(byteAddress / lineSizeBytes)`).
   - Rejects non-safe-integer or negative `byteAddress`, and rejects `lineSizeBytes` that is not a positive power-of-two safe integer.

2. `countLineTransfers(addresses: number[], lineSizeBytes = 64): { totalAccesses: number; lineTransfers: number; coalescedHits: number }`
   - Simulates a one-line streaming cache buffer over `addresses` in order:
     - For an empty array, returns `{ totalAccesses: 0, lineTransfers: 0, coalescedHits: 0 }`.
     - For each address, computes its line index. If it differs from the previous access's line index (or is the first access), increment `lineTransfers` and update the active line; otherwise increment `coalescedHits`.
   - Rejects non-arrays, sparse arrays, or invalid element addresses/line sizes.

3. `measureSpanLines(startAddress: number, byteLength: number, lineSizeBytes = 64): number`
   - Returns how many distinct aligned cache lines a contiguous `[startAddress, startAddress + byteLength)` access touches.
   - Returns `0` when `byteLength === 0`; otherwise computes `cacheLineIndex(startAddress + byteLength - 1, lineSizeBytes) - cacheLineIndex(startAddress, lineSizeBytes) + 1`.
   - Rejects negative `byteLength`, non-safe-integer inputs, or when `startAddress + byteLength` exceeds `Number.MAX_SAFE_INTEGER`.
