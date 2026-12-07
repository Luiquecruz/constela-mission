Implement `computeAmat(levels, ramLatencyNs)` in TypeScript to compute multi-level Average Memory Access Time (AMAT) and its per-tier latency breakdown:

```ts
export interface CacheLevel {
  name: string;
  hitTimeNs: number;
  missRate: number;
}
```

- Validates:
  - `levels` is a non-empty, non-sparse array; each entry has a non-empty string `name`, a finite non-negative `hitTimeNs`, and a finite `missRate` in `[0, 1]`.
  - `ramLatencyNs` is a finite non-negative number.
- Walks `levels` from fastest (`levels[0]`) to slowest (`levels[n - 1]`), starting with `reachProbability = 1`:
  - Adds `{ name: level.name, contributionNs: reachProbability * level.hitTimeNs }` to `breakdown`.
  - Multiplies `reachProbability *= level.missRate`.
- Appends `{ name: 'RAM', contributionNs: reachProbability * ramLatencyNs }` to `breakdown`.
- Sums all `contributionNs` entries to return `{ amatNs, breakdown }`.
