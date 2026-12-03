Implement three unsigned 32-bit non-cryptographic hashing helpers in TypeScript:

1. `fnv1a32(text: string): number`
   - Rejects non-string inputs.
   - Encodes `text` to UTF-8 bytes with `TextEncoder`.
   - Starts with `0x811c9dc5`, and for each byte `b` computes `hash = Math.imul(hash ^ b, 0x01000193) >>> 0`.
   - Returns an unsigned 32-bit integer in `[0, 0xFFFFFFFF]`.

2. `avalancheMix32(value: number): number`
   - Rejects non-integer inputs or integers outside `[0, 0xFFFFFFFF]`.
   - Applies Murmur3 `fmix32`:
     - `h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0;`
     - `h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0;`
     - `h ^= h >>> 16; return h >>> 0;`

3. `measureBucketDistribution(keys: string[], bucketCount: number, useAvalanche = true): BucketDistribution`
   - Rejects non-array/sparse `keys`, non-string items, or `bucketCount` outside `1..100_000`.
   - Hashes each key with `fnv1a32(key)` (and passes through `avalancheMix32` when `useAvalanche` is true), mapping to `hash % bucketCount`.
   - Returns `{ bucketCounts, maxBucketLoad, emptyBuckets, collisionCount }`, where `collisionCount` is `sum(max(0, count - 1))`.
