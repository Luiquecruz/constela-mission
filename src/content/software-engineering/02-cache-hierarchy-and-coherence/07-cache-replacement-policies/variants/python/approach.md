1. Validate `tags`, `ways >= 1`, `policy`, and each non-negative integer tag (rejecting booleans and unhashable policy types with `ValueError`).
2. Maintain `resident_tags` from oldest/least-recently-used at index `0` to newest/most-recently-used at the end.
3. On a hit, increment `hits` and reposition the tag to the tail only if `policy == "lru"`.
4. On a miss, increment `misses`, evict index `0` when at capacity `ways`, and append the incoming tag.
