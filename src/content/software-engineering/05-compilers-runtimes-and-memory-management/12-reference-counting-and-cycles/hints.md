Use an explicit worklist queue when decrementing `refCount`: whenever an object hits `0`, remove it from `live`, increment `reclaimedCount`, and enqueue every child in its outgoing edge set for decrement.

---

Make sure self-cycles (`fromId === toId`) and already-freed guards in the worklist don't decrement an object after it has already been popped and deleted from `live`.

---

Compute `detectLeakedCycles()` with BFS from all nodes having `rootRefs > 0`, returning unvisited live IDs sorted in ordinal code-point order.
