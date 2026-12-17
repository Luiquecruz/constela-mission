1. Write geometry validation checking non-null `config`, positive power-of-two fields, and `CacheSizeBytes >= (long)LineSizeBytes * Ways`.
2. In `DecodeAddress`, verify `address >= 0` and compute `setCount`, `lineIndex`, `offset`, `setIndex`, and `tag`.
3. In `DetectSetConflicts`, decode each address into a `Dictionary<int, HashSet<long>>` keyed by `SetIndex`.
4. Track the maximum `HashSet` count and collect sorted set indices exceeding `config.Ways`.
