Implement `NonCryptoHash` and `BucketDistribution` in C# modeling unsigned 32-bit FNV-1a and Murmur3 `fmix32` avalanche dispersion:

- `BucketDistribution(IReadOnlyList<int> BucketCounts, int MaxBucketLoad, int EmptyBuckets, int CollisionCount)`
- `uint NonCryptoHash.Fnv1a32(string text)`: UTF-8 bytes (`Encoding.UTF8.GetBytes`), `0x811c9dc5u` basis, `0x01000193u` prime, unchecked `uint` multiplication.
- `uint NonCryptoHash.AvalancheMix32(uint value)`: Murmur3 `fmix32` using `uint` logical shifts and unchecked multiplications (`0x85ebca6bu`, `0xc2b2ae35u`).
- `BucketDistribution NonCryptoHash.MeasureBucketDistribution(IReadOnlyList<string> keys, int bucketCount, bool useAvalanche = true)`: validates `1 <= bucketCount <= 100_000`, non-null keys, counts bucket loads, empty buckets, and collisions.
