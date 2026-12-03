1. Validate `ways`, `policy`, and every entry of `tags` (rejecting sparse arrays and negative or non-integer tags).
2. Maintain `residentTags` ordered from eviction candidate at index `0` to newest entry at the tail.
3. On a hit, increment `hits` and, only when `policy === 'lru'`, remove the tag from its old slot and push it to the tail.
4. On a miss, increment `misses`; if `residentTags.length === ways`, shift out index `0` and increment `evictions`, then push the new tag.
