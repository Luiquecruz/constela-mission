Implement two functions modeling set-associative address decoding and conflict detection in TypeScript:

```ts
export interface CacheConfig {
  cacheSizeBytes: number;
  lineSizeBytes: number;
  ways: number;
}
```

1. `decodeCacheAddress(address: number, config: CacheConfig): { tag: number; setIndex: number; offset: number; setCount: number }`
   - Validates that `address` is a non-negative safe integer, and that `cacheSizeBytes`, `lineSizeBytes`, and `ways` are positive power-of-two safe integers with `cacheSizeBytes >= lineSizeBytes * ways`.
   - Computes:
     - `setCount = cacheSizeBytes / (lineSizeBytes * ways)`
     - `lineIndex = Math.floor(address / lineSizeBytes)`
     - `offset = address % lineSizeBytes`
     - `setIndex = lineIndex % setCount`
     - `tag = Math.floor(lineIndex / setCount)`

2. `detectSetConflicts(addresses: number[], config: CacheConfig): { maxOccupancy: number; conflictingSets: number[] }`
   - Decodes each address in `addresses` (rejecting non-arrays, sparse arrays, or invalid element addresses).
   - Tracks the set of **distinct** `tag` values seen in each `setIndex`.
   - Returns:
     - `maxOccupancy`: highest count of distinct tags mapped to any single set (`0` if `addresses` is empty).
     - `conflictingSets`: sorted ascending list of `setIndex` values whose distinct tag count strictly exceeds `config.ways`.
