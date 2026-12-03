Implement `simulate_set_replacement(tags: list[int], ways: int, policy: str) -> dict[str, int | list[int]]` in Python modeling replacement inside a single N-way cache set:

- Validates that `tags` is a list of non-negative integers (rejecting booleans), `ways` is an integer `>= 1` (rejecting booleans), and `policy` is a string equal to `"lru"` or `"fifo"` (`ValueError` otherwise).
- Processes each tag in order:
  - **Hit** (tag already in `resident_tags`): increment `hits`. Under `"lru"`, move that tag to the end (most-recently-used); under `"fifo"`, leave `resident_tags` order unchanged.
  - **Miss** (tag absent): increment `misses`. If `len(resident_tags) == ways`, pop index `0` and increment `evictions`; then append the new tag to the end.
- Returns `{"hits": hits, "misses": misses, "evictions": evictions, "resident_tags": resident_tags}`.
