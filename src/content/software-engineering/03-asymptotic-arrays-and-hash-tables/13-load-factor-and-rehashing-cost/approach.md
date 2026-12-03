1. Validate `keys` (dense array of strings), `config` fields (`1..100_000`, `0 < maxLoadFactor <= 1`, `growthFactor > 1`), and finite `0 <= loadFactor < 1`.
2. Deduplicate keys with a `Set<string>` inside `simulateRehashing`, growing capacity in a `while` loop whenever `(size + 1) / capacity > maxLoadFactor` before inserting the new key.
3. Implement `estimateExpectedProbes` using Knuth's analytical formulas for chaining, successful linear probing, and unsuccessful linear probing.
