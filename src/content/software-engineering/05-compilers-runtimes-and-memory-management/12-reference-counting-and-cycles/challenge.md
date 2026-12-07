Implement `RefCountHeap` in TypeScript simulating deterministic reference counting, cascading reclamation, and cycle leak detection:

- **`allocate(id: string, sizeBytes: number): void`**:
  - Validate non-empty trimmed unique `id` and integer `1 <= sizeBytes <= 100,000,000`.
  - Initialize object with `rootRefs = 1`, `refCount = 1`, and empty outgoing edges.
- **`addEdge(fromId: string, toId: string): void`**:
  - Validate both `fromId` and `toId` exist in live objects. If unique directed edge `fromId -> toId` is not yet present, add it and increment `refCount` on `toId` (idempotent no-op if already present).
- **`removeEdge(fromId: string, toId: string): number`**:
  - Validate both exist and edge `fromId -> toId` exists; remove the edge and decrement `toId`'s `refCount`, triggering cascading reclamation of any object reaching `0` (also freeing outgoing references cleanly). Return count of objects reclaimed by this call.
- **`releaseRoot(id: string): number`**:
  - Validate `id` exists and `rootRefs > 0`; decrement `rootRefs` and `refCount`, cascading reclamation if `0`. Return count of objects reclaimed by this call.
- **`detectLeakedCycles(): string[]`**:
  - Perform reachability BFS/DFS from all live objects with `rootRefs > 0` across outgoing edges; return sorted (`String` ordinal) IDs of live objects unreachable from any root.
- **`stats(): RefCountStats`**:
  - Return `{ liveCount, reclaimedCount, liveBytes, leakedCycleIds, leakedBytes }`.
