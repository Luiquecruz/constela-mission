1. Validate `tags`, `ways >= 1`, `policy`, and each non-negative tag before simulation.
2. Keep a `List<int>` ordered from eviction candidate at index `0` to newest tag at the tail.
3. On a hit, increment `hits` and move the entry to the tail only when `policy == "lru"`.
4. On a miss, increment `misses`, remove index `0` if full while incrementing `evictions`, and add the new tag.
