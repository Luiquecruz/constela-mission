Implement `analyzeHeapSnapshot(snapshot: HeapSnapshot): HeapAnalysisResult` in TypeScript to compute exact dominator trees and retained sizes:

- **Input (`snapshot`)**: `{ roots: string[], nodes: Array<{ id: string; sizeBytes: number; refs: string[] }> }`.
  - Validate unique non-empty trimmed `id` per node, integer `0 <= sizeBytes <= 100,000,000`, every root ID in `roots` exists in `nodes`, and every `ref` in `node.refs` exists in `nodes` (reject dangling references).
- **Computation**:
  1. Trace reachable nodes starting from `roots` (BFS/DFS); ignore unreachable islands (`reachableCount = reachable.size`, `totalReachableBytes = sum(shallowBytes)`).
  2. Attach a virtual `'__SUPER_ROOT__'` predecessor edge to each unique root node, and compute exact dominator sets `dom[v]` over reachable nodes via iterative fixed-point intersection (`dom[v] = {v} ∪ ⋂ dom[p]` over reachable predecessors `p`).
  3. Find each reachable node's `immediateDominator` (the strict dominator `d != v` with `|dom[d]| === |dom[v]| - 1`, or `null` when `d` is `'__SUPER_ROOT__'`).
  4. Compute `retainedBytes` for node `u` as the sum of `sizeBytes` over all reachable nodes `w` where `dom[w].has(u)`.
- **Output**: `{ reachableCount, totalReachableBytes, nodes }`, with `nodes` formatted `{ id, shallowBytes, retainedBytes, immediateDominator }` and sorted by `retainedBytes` descending, then `id` ordinal ascending.
