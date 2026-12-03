1. Implement unsigned 32-bit UTF-8 FNV-1a and Murmur3 `fmix32` helpers generating `(h1, h2)` per key.
2. Back `BloomFilter` with `Uint8Array(Math.ceil(bitCount / 8))`, implementing `add`, `mightContain` (all-bits check), `fillRatio`, and `estimatedFalsePositiveRate`.
3. Implement `optimalBloomParams` applying the ceiling bit-count and clamped rounded hash-count formulas.
