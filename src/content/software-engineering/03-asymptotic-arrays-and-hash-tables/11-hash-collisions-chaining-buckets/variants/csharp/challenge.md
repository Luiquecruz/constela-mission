Implement `ChainingHashTable` and its result records in C# backed by UTF-8 FNV-1a bucket routing:

- `ChainingLookupResult(bool Found, string? Value, int Comparisons)`
- `ChainingStats(int Size, int BucketCount, double LoadFactor, int MaxChainLength, int NonEmptyBuckets)`
- `new ChainingHashTable(int bucketCount)` (`1 <= bucketCount <= 100_000`).
- `int Set(string key, string value)`: updates matching entry in place (returning `idx + 1`) or appends (returning prior chain length and incrementing `Size`).
- `ChainingLookupResult Get(string key)`
- `bool Delete(string key)`
- `ChainingStats Stats()`
