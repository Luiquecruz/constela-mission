1. Implement UTF-8 `Fnv1aSeeded` and `Fmix32` helpers in `unchecked` `uint` arithmetic.
2. Back `BloomFilter` with `byte[(bitCount + 7) / 8]` implementing `Add`, `MightContain`, `FillRatio`, and `EstimatedFalsePositiveRate`.
3. Implement `BloomMath.OptimalBloomParams` with explicit validation and `MidpointRounding.AwayFromZero`.
