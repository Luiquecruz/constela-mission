Implement `simulateSetReplacement(tags, ways, policy)` in TypeScript modeling replacement inside a single N-way cache set:

```ts
export function simulateSetReplacement(
  tags: number[],
  ways: number,
  policy: 'lru' | 'fifo',
): { hits: number; misses: number; evictions: number; residentTags: number[] }
```

- Validates that `tags` is a non-sparse array of non-negative safe integers, `ways` is a positive safe integer (`>= 1`), and `policy` is either `'lru'` or `'fifo'`.
- Processes each tag in order:
  - **Hit** (tag already in `residentTags`): increment `hits`. Under `'lru'`, move that tag to the end (most-recently-used); under `'fifo'`, leave `residentTags` order unchanged.
  - **Miss** (tag absent): increment `misses`. If `residentTags.length === ways`, remove the first element (index `0`, oldest/LRU) and increment `evictions`; then append the new tag to the end.
- Returns `{ hits, misses, evictions, residentTags }` with `residentTags` ordered from oldest/least-recently-used to newest/most-recently-used.
