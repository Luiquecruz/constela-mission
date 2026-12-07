Implement a bit-packed `BloomFilter` and `optimalBloomParams` calculator in TypeScript:

1. Deterministic double hashing over UTF-8 bytes:
   - `fnv1a32(key, seed)`: `h = (0x811c9dc5 ^ (seed >>> 0)) >>> 0`, then FNV-1a prime `0x01000193` per UTF-8 byte, followed by Murmur3 `fmix32` avalanche (`^= >>> 16`, `* 0x85ebca6b`, `^= >>> 13`, `* 0xc2b2ae35`, `^= >>> 16`).
   - `h1 = fmix32(fnv1a32(key, 0))` and `h2 = (fmix32(fnv1a32(key, 0x9e3779b9)) | 1) >>> 0`.
   - Probe bit `i` (`0 <= i < hashCount`): `(h1 + i * h2) % bitCount`.

2. `class BloomFilter(bitCount: number, hashCount: number)`
   - Validates `8 <= bitCount <= 1_000_000` and `1 <= hashCount <= 16`; backs bits with `Uint8Array(Math.ceil(bitCount / 8))`.
   - `add(key: string): void`: sets all `hashCount` bit positions (incrementing internal `setBits` only when a `0` bit flips to `1`) and increments `insertedCount`.
   - `mightContain(key: string): boolean`: returns `true` ONLY when ALL `hashCount` probed bits are `1`.
   - `fillRatio(): number`: `setBits / bitCount`.
   - `estimatedFalsePositiveRate(): number`: `insertedCount === 0 ? 0 : Math.pow(1 - Math.exp((-hashCount * insertedCount) / bitCount), hashCount)`.

3. `optimalBloomParams(expectedItems: number, targetFpRate: number): { bitCount: number; hashCount: number }`
   - Validates safe integer `1 <= expectedItems <= 10_000_000` and finite `0 < targetFpRate < 1`.
   - `bitCount = Math.max(8, Math.ceil(-(expectedItems * Math.log(targetFpRate)) / (Math.LN2 * Math.LN2)))`.
   - `hashCount = Math.max(1, Math.min(16, Math.round((bitCount / expectedItems) * Math.LN2)))`.
