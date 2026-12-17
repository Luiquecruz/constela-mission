1. Validate `coreCount >= 1`, non-sparse `ops`, valid core indices `0 <= core < coreCount`, and `op` in `{'read', 'write'}`.
2. Initialize `states` as `Array(coreCount).fill('I')` alongside zeroed counters `invalidations`, `writebacks`, and `busTransactions`.
3. Handle `'read'` misses (`'I'`): increment `busTransactions`, flush any `'M'` owner to `'S'` (`writebacks++`), downgrade any `'E'` peer to `'S'`, or become `'E'` if no peer caches the line.
4. Handle `'write'` operations: keep `'M'` and `'E -> M'` silent; on `'S'` or `'I'` increment `busTransactions`, write back any `'M'` peer, invalidate all non-`'I'` peers (`invalidations++` per peer), and set the writer to `'M'`.
