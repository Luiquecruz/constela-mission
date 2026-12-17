Implement a separate-chaining `ChainingHashTable` class in TypeScript backed by UTF-8 FNV-1a bucket routing:

- `new ChainingHashTable(bucketCount: number)`
  - Validates integer `bucketCount` in `1..100_000`.
  - Routes each `string` key to bucket `fnv1a32(key) % bucketCount`.
- `set(key: string, value: string): number`
  - Rejects non-string `key` or `value`.
  - Scans the target bucket chain in insertion order:
    - If `key` exists at index `idx`, overwrites its value in place (no duplicate entry, no `size` increase) and returns `idx + 1` comparisons.
    - Otherwise appends `{ key, value }`, increments `size`, and returns the prior chain length (number of existing entries compared before append).
- `get(key: string): { found: boolean; value: string | null; comparisons: number }`
  - Rejects non-string `key`.
  - Scans the bucket; returns `{ found: true, value, comparisons: idx + 1 }` on match or `{ found: false, value: null, comparisons: chain.length }` on miss.
- `delete(key: string): boolean` — removes matching entry if present (deleting empty bucket storage cleanly), decrements `size`, returns `true`; otherwise `false`.
- `stats(): { size: number; bucketCount: number; loadFactor: number; maxChainLength: number; nonEmptyBuckets: number }`
