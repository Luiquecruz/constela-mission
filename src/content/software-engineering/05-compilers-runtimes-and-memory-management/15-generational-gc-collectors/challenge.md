Implement `GenerationalGc` in TypeScript simulating Gen 0, Gen 1, Gen 2 (Tenured) lifetimes, write-barrier remembered sets, and minor vs. major collections:

- **`constructor(config: { edenCapacityBytes: number; promotionAge: number })`**:
  - Validate integer `1 <= edenCapacityBytes <= 100,000,000` and `1 <= promotionAge <= 10`.
- **`allocate(id: string, sizeBytes: number): void`**:
  - Validate unique non-empty trimmed `id` and integer `1 <= sizeBytes <= edenCapacityBytes`. Starts in generation `0` with `age = 0`.
- **`addRoot(id)` / `removeRoot(id)`**, **`addReference(fromId, toId)` / `removeReference(fromId, toId)`**:
  - Maintain roots and directed edges; write barrier records `(fromId, toId)` in `rememberedSet` whenever `from.gen === 2 && to.gen < 2`.
- **`minorCollect(): MinorCollectResult`**:
  - Increment `minorCollections`. Trace young objects (`gen < 2`) reachable from young `roots` plus active `rememberedSet` entries (`rememberedRootsScanned` = count of unique live `(fromId, toId)` remembered edges where `from.gen === 2 && to.gen < 2`).
  - Sweep unmarked young objects (leaving Gen 2 objects untouched!). Increment `age` on surviving young objects: if `age >= promotionAge`, promote to `gen = 2` (record in sorted `promotedIds`, `totalPromotions++`, update remembered set if newly promoted Gen 2 points to remaining young children, and clear incoming remembered entries targeting it); else move to `gen = 1`.
  - Return `{ reclaimedCount, reclaimedBytes, promotedCount, promotedIds, rememberedRootsScanned }`.
- **`majorCollect(): MajorCollectResult`**:
  - Increment `majorCollections`. Full Mark-and-Sweep from ALL `roots` across ALL generations (`0, 1, 2`), pruning dead objects and refreshing the remembered set. Return `{ reclaimedCount, reclaimedBytes, liveCount, liveBytes }`.
- **`stats(): GenerationalStats`**:
  - Return `{ gen0Count, gen1Count, gen2Count, rememberedSetSize, minorCollections, majorCollections, totalPromotions }`.
