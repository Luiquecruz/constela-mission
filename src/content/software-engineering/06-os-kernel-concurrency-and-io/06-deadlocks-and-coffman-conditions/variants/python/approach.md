## Modeling Coffman's Four Conditions

Each lock (`lock_id`) enforces **mutual exclusion** (`lock_owner[lock_id]`) and **no preemption** (`release` throws if called by any thread other than the current owner). **Hold and wait** arises whenever a thread keeping entries in `held_locks[thread_id]` gets blocked appending to `waiters[lock_id]`.

## Detecting Arbitrarily Long Cycles

Because a thread blocks on at most one `lock_id` at a time (`waiting_on[thread_id]`), the wait-for graph has out-degree $\le 1$:

```python
curr = start_thread
visited = {}
path = []
while curr and curr not in visited:
    visited[curr] = len(path)
    path.append(curr)
    lock_id = waiting_on.get(curr)
    curr = lock_owner.get(lock_id) if lock_id is not None else None
```

If `curr` is already in `visited`, `path[visited[curr]:]` is an exact directed cycle. Rotating it to start at `min(cycle)` gives a canonical cycle signature.

## Breaking Circular Wait by Total Ordering

When `enforce_lock_order=True`, `acquire` checks all currently held locks `h` for `thread_id`. Rejecting `lock_id <= h` enforces strict ascending acquisition order across threads, proving Coffman's circular-wait condition cannot hold.
