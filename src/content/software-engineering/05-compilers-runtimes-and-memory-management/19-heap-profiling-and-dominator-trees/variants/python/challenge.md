Implement `analyze_heap_snapshot(snapshot: dict) -> dict` in Python to compute exact dominator trees and retained sizes:

- **Input (`snapshot`)**: `{"roots": list[str], "nodes": list[{"id", "size_bytes", "refs"}]}`.
  - Validate unique non-empty trimmed string `id`, integer `0 <= size_bytes <= 100_000_000` (reject `bool`), every root exists in `nodes`, and every reference exists in `nodes`.
- **Algorithm**:
  1. Extract reachable nodes from `roots` via iterative DFS/BFS, ignoring disconnected garbage.
  2. Connect virtual `SUPER_ROOT` (`0`) to every unique root and solve exact dominators via fixed-point intersection `dom[u] = {u} | intersection(dom[p] for p in preds[u])`.
  3. Find `immediate_dominator` as the strict dominator `d` whose `len(dom[d]) == len(dom[u]) - 1` (`None` when `SUPER_ROOT`).
  4. Accumulate `retained_bytes[d]` by summing `size_bytes[u]` for every `d in dom[u]`.
- **Output**: `{"reachable_count", "total_reachable_bytes", "nodes"}` where each node entry has `{"id", "shallow_bytes", "retained_bytes", "immediate_dominator"}` sorted by `(-retained_bytes, id)`.
