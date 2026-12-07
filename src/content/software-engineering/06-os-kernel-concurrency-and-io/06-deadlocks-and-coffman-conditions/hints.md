Follow transitive wait-for hops `curr = ownerOf(waitingOn.get(curr))` inside a loop with a path array so 3-hop and N-hop deadlock rings are detected cleanly.

---

Canonicalize any detected cycle `[t_k, ...]` by rotating it so the minimum ordinal `threadId` is at index `0` before deduplicating or sorting in `detectDeadlocks()`.

---

Enforce strict `compareOrdinal(lockId, held) <= 0` rejection inside `acquire` when `enforceLockOrder` is enabled BEFORE modifying ownership or waiter queues.
