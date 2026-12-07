# Heap Profiling, Snapshots, and Dominator Trees

Inspecting total live bytes in a production heap dump rarely points directly at the root culprit: thousands of tiny string objects show up at the top by shallow count while a single hidden controller object retains every single one of them. Heap profilers pinpoint true retention culprits by building the graph's **Dominator Tree** and computing **Retained Size**.

You need: Managed Memory Leaks: Accidental Live Retention and Tracing Garbage Collection: Mark and Sweep.

## Shallow Size vs. Retained Size

Every live heap node carries two distinct memory metrics:

- **Shallow Size (`shallowBytes`):** Memory consumed directly by the object itself (its object header and inline primitive/pointer fields)—for example `32` bytes for an `ArrayList` wrapper excluding the multi-megabyte buffer elements it references.
- **Retained Size (`retainedBytes`):** Total bytes across the entire reachable subgraph that **would become unreachable and reclaimable immediately if this one object were freed**! Finding true retained size requires **dominator analysis** rather than naive BFS descendant sums.

## Exact Dominance on Diamond and Cyclic Graphs

A reachable node `d` **dominates** node `n` (`d ∈ dom(n)`) if and only if **every directed path** from the virtual root (`SUPER_ROOT -> roots`) to `n` must pass through `d`. The **immediate dominator (`idom(n)`)** is the closest strict dominator parent above `n`.

Consider a diamond graph rooted at `Controller`: `Controller -> ServiceA -> SharedCache (10 MiB)` and `Controller -> ServiceB -> SharedCache (10 MiB)`:
- Deleting `ServiceA` alone will **not** reclaim `SharedCache`, because `ServiceB` still reaches it! Therefore `ServiceA`'s `retainedBytes` excludes `SharedCache` completely!
- Instead, both `Controller` and `SharedCache` trace back through `{SUPER_ROOT, Controller}`, placing `SharedCache`'s `immediateDominator` directly on `Controller`—so `Controller.retainedBytes` captures all `10+ MiB` accurately while `ServiceA` and `ServiceB` report only their tiny shallow wrappers.

## What breaks in production

Engineers triaging an OOM heap dump sorted by **Shallow Size** chase innocent `string` or `byte[]` leaves (`100` bytes each) instead of inspecting the **Retained Size Dominator Tree**—or compute naive descendant closure sums across shared diamond references (`10 × SharedCache = 100 MiB` phantom bloat), blaming healthy sibling caches while missing the actual retaining root singleton.

## Common mistakes

- Summing shallow sizes of all reachable descendants of node `u` instead of summing **only nodes whose strict dominator set contains `u`**, double-counting shared diamond subgraphs.
- Including disconnected unreachable garbage objects inside dominator fixed-point iterations instead of filtering strictly to nodes reachable from `roots` first.
- Failing on cyclic object references (`A <-> B`) during retained-size traversals instead of using fixed-point set intersection (`dom(n) = {n} ∪ ⋂ dom(p)` over predecessors).

## In practice

Capture two or three heap snapshots across sustained production traffic (`T0 -> T1 -> T2`), filter out ephemeral unrooted garbage, inspect the Dominator Tree ranked by `retainedBytes` descending, and check `immediateDominator` chains upward until reaching the root `Map`, `EventEmitter`, or static container holding leaked entries alive.

## Check yourself

1. Why is `SharedCache`'s size excluded from `ServiceA.retainedBytes` in the diamond `Root -> ServiceA -> SharedCache` and `Root -> ServiceB -> SharedCache`?
2. How does fixed-point set intersection (`dom(n) = {n} ∪ ⋂ dom(pred)`) compute exact dominators even when graphs contain arbitrary cycles?
3. If node `Dead` has zero path from any root in `snapshot.roots`, why must it be excluded from reachable dominator totals?
