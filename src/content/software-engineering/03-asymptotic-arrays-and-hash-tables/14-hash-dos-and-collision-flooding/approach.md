1. Implement `seededHash32` encoding keys to UTF-8 bytes, XORing `seed >>> 0` into `0x811c9dc5`, running FNV-1a, and mixing via Murmur3 `fmix32`.
2. Validate `keys` and `config`, explicitly branching on `seed === null` vs `seed !== null` so `seed === 0` uses `seededHash32`.
3. Accumulate insertions inside a lazy bucket map, counting key comparisons and buckets exceeding `maxBucketThreshold`.
