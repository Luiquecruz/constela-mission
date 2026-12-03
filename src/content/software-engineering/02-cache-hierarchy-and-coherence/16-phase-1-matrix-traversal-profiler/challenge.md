Implement `profileMatrixTraversal(matrix, cache)` in TypeScript combining row-major addressing, N-way set-associative LRU simulation, and AMAT latency calculation:

```ts
export interface MatrixSpec {
  rows: number;
  cols: number;
  elementBytes: number;
}

export interface CacheProfileConfig {
  cacheSizeBytes: number;
  lineSizeBytes: number;
  ways: number;
  l1HitNs: number;
  ramLatencyNs: number;
}
```

- Validates:
  - `rows`, `cols`, and `elementBytes` are positive safe integers with `rows * cols <= 100_000`.
  - `cacheSizeBytes`, `lineSizeBytes`, and `ways` are positive power-of-two safe integers with `cacheSizeBytes >= lineSizeBytes * ways`.
  - `l1HitNs` and `ramLatencyNs` are finite non-negative numbers.
- Simulates two independent cold caches (initially empty sets) using `address(r, c) = (r * cols + c) * elementBytes`:
  - `rowMajor`: outer `r = 0 .. rows - 1`, inner `c = 0 .. cols - 1`.
  - `colMajor`: outer `c = 0 .. cols - 1`, inner `r = 0 .. rows - 1`.
- For each address: decode `lineIndex = Math.floor(address / lineSizeBytes)`, `setIndex = lineIndex % setCount`, `tag = Math.floor(lineIndex / setCount)` (`setCount = cacheSizeBytes / (lineSizeBytes * ways)`), and update that set's LRU queue of capacity `ways`.
- Computes per-traversal metrics: `accesses = rows * cols`, `hitRate = hits / accesses`, `totalLatencyNs = accesses * l1HitNs + misses * ramLatencyNs`, `amatNs = totalLatencyNs / accesses`.
- Returns `{ rowMajor, colMajor, speedupRatio }` where `speedupRatio = rowMajor.totalLatencyNs === 0 ? 1 : colMajor.totalLatencyNs / rowMajor.totalLatencyNs`.
