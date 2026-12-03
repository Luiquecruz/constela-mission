Track three core maps: `lock_owner: dict[str, str]`, `waiters: dict[str, deque[str]]` (FIFO), `held_locks: dict[str, set[str]]`, and `waiting_on: dict[str, str]`. Every blocked thread has at most one outgoing edge in the wait-for graph (`thread -> lock_owner[waiting_on[thread]]`).

---

Because each waiting thread waits on a single lock owned by at most one thread, every node in the wait-for graph has out-degree at most 1. Walking forward from `start` while maintaining `visited: dict[str, int]` (mapping thread ID to step index in `path`) finds any reachable cycle cleanly without recursion.

---

When a cycle slice `path[idx:]` is found, rotate it so its lexicographically smallest element (`min(cycle)`) sits at index 0. That guarantees `["t2", "t1"]` and `["t1", "t2"]` normalize to the identical list `["t1", "t2"]` for deduplication and assertions.
