Implement `simulateMesi(coreCount, ops)` in TypeScript modeling MESI cache coherence transitions for one cache line shared across `coreCount` cores:

```ts
export type MesiState = 'M' | 'E' | 'S' | 'I';
export interface CoreOp {
  core: number;
  op: 'read' | 'write';
}
```

- Validates that `coreCount` is a positive safe integer (`>= 1`), `ops` is a non-sparse array, every `core` is an integer in `0 .. coreCount - 1`, and every `op` is `'read'` or `'write'`.
- Initializes all `coreCount` cores to `'I'`, with `invalidations = 0`, `writebacks = 0`, and `busTransactions = 0`.
- Transition rules per operation:
  - `'read'` by core `c`:
    - If `states[c]` is `'M'`, `'E'`, or `'S'`: local hit (no bus transaction).
    - If `states[c]` is `'I'`: increment `busTransactions`. If another core holds `'M'`, increment `writebacks`, set that core to `'S'`, and set `states[c] = 'S'`; else if any other core holds `'E'` or `'S'`, downgrade any `'E'` peer to `'S'` and set `states[c] = 'S'`; else set `states[c] = 'E'`.
  - `'write'` by core `c`:
    - If `states[c]` is `'M'`: local hit (no bus transaction).
    - If `states[c]` is `'E'`: silent local upgrade `states[c] = 'M'` (no bus transaction).
    - If `states[c]` is `'S'`: increment `busTransactions`; for every other core holding `'S'`, set it to `'I'` and increment `invalidations` by `1`; set `states[c] = 'M'`.
    - If `states[c]` is `'I'`: increment `busTransactions`; for every other core holding `'M'`, increment `writebacks` and `invalidations` and set it to `'I'`; for every other core holding `'E'` or `'S'`, increment `invalidations` and set it to `'I'`; set `states[c] = 'M'`.
- Returns `{ states, invalidations, writebacks, busTransactions }`.
