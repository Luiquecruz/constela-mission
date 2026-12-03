Implement an open-addressing hash table class `OpenAddressingTable` supporting `'linear'` and `'robin-hood'` probing with safe tombstone deletions in TypeScript:

- `new OpenAddressingTable(capacity: number, strategy: 'linear' | 'robin-hood' = 'linear', hashFn?: (key: string) => number)`
  - Validates `capacity` (`1..100_000`) and `strategy`. Defaults `hashFn` to UTF-8 unsigned 32-bit FNV-1a; maps `home = ((hashFn(key) >>> 0) % capacity)`.
- `insert(key: string, value: string): { probes: number; swaps: number }`
  - Rejects non-string `key` or `value`.
  - If `key` already exists along its probe path, updates its value in place (`{ probes, swaps: 0 }`).
  - If table is full (`size === capacity`) and `key` is new, throws an `Error`.
  - Under `'linear'`: inserts into the first tombstone seen (or the stopping `EMPTY` slot) with `swaps = 0`.
  - Under `'robin-hood'`: probes from `home` tracking `dist = 0, 1, ...` and `probes`. When encountering `EMPTY` or `TOMBSTONE`, writes `{ key, value, psl: dist }` (decrementing `tombstones` if reusing a tombstone). When encountering an occupied slot with `slot.psl < dist`, swaps with that slot (`swaps++`) and continues probing with `dist = slot.psl + 1`.
- `get(key: string): { found: boolean; value: string | null; probes: number }`
  - Probes up to `capacity` slots from `home`, skips tombstones, and stops on `EMPTY` (or after visiting `capacity` slots when no `EMPTY` slot exists). Under `'robin-hood'`, also terminates early if `slot.psl < dist` as long as tombstone reuse has not invalidated that displacement invariant.
- `delete(key: string): boolean` — replaces matching entry with a tombstone marker (`tombstones++`, `size--`) and returns `true`; returns `false` if absent.
- `stats(): { size: number; capacity: number; tombstones: number; maxProbeDistance: number }`
