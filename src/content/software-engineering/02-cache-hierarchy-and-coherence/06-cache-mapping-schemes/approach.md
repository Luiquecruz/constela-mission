1. Validate `config` so `cacheSizeBytes`, `lineSizeBytes`, and `ways` are positive powers of two and `cacheSizeBytes` is at least `lineSizeBytes * ways`.
2. In `decodeCacheAddress`, compute `setCount`, `lineIndex`, `offset`, `setIndex`, and `tag` using floor division and modulo arithmetic.
3. In `detectSetConflicts`, iterate through `addresses` with an index loop (rejecting sparse holes), decode each address, and add its `tag` into a per-set `Set`.
4. Summarize `maxOccupancy` across all observed sets and sort the set indices whose distinct tag count exceeds `config.ways`.
