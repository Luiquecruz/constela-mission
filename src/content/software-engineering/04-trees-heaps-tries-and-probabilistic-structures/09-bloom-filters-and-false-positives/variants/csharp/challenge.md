Implement `BloomParams`, `BloomFilter`, and `BloomMath.OptimalBloomParams` in C#:

- `public record BloomParams(int BitCount, int HashCount);`
- `BloomFilter(int bitCount, int hashCount)` (`8 <= bitCount <= 1_000_000`, `1 <= hashCount <= 16`, backed by `byte[(bitCount + 7) / 8]`).
  - Double hashing with UTF-8 FNV-1a + Murmur3 `fmix32`: `ulong h1`, `ulong h2 = ... | 1u`, `bitIdx = (int)((h1 + (ulong)i * h2) % (ulong)bitCount)`.
  - `void Add(string key)`, `bool MightContain(string key)`, `double FillRatio()`, `double EstimatedFalsePositiveRate()`.
- `BloomParams BloomMath.OptimalBloomParams(int expectedItems, double targetFpRate)`:
  - Validates `1 <= expectedItems <= 10_000_000` and finite `0 < targetFpRate < 1`.
  - Rounds `HashCount` using `MidpointRounding.AwayFromZero` clamped to `[1, 16]`.
