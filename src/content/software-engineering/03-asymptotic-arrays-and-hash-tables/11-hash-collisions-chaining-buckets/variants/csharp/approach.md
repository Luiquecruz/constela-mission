1. Implement unsigned 32-bit UTF-8 FNV-1a helper modulo `(uint)bucketCount`.
2. Back buckets with `Dictionary<int, List<(string Key, string Value)>>` after validating `1 <= bucketCount <= 100_000`.
3. Implement `Set`, `Get`, `Delete`, and `Stats` enforcing non-null strings.
