Implement `MarkSweepCollector` in TypeScript modeling iterative cycle-safe Mark-and-Sweep garbage collection:

- **`allocate(id: string, sizeBytes: number): void`**: validate unique non-empty trimmed `id` and integer `1 <= sizeBytes <= 100,000,000`. Newly allocated objects are live in the heap with zero initial root pins until `addRoot(id)` is called.
- **`addRoot(id: string): void` / `removeRoot(id: string): void`**: validate live `id`; register or remove `id` from active GC roots (idempotent).
- **`addReference(fromId: string, toId: string): void` / `removeReference(fromId: string, toId: string): void`**: validate both IDs exist; attach or detach directed reference edge `fromId -> toId` (idempotent).
- **`collect(): CollectResult`**:
  1. Clear mark bits before starting; traverse iteratively from all active `roots` (marking each node **before** pushing onto the worklist so cycles stay $O(V + E)$).
  2. Sweep all unmarked objects (`sweptCount`, `reclaimedBytes`, ordinal-sorted `reclaimedIds`), prune edges referencing swept IDs, and clear mark bits on all remaining survivors.
  3. Return `{ markedCount, sweptCount, reclaimedBytes, liveBytes, reclaimedIds }`.
- **`liveIds(): string[]`**: return ordinal-sorted currently live object IDs.
