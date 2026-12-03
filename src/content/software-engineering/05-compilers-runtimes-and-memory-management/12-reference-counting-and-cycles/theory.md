# Reference Counting and Circular Reference Leaks

Instead of pausing the world periodically to trace every live pointer, **reference counting** tracks how many incoming references (`refCount`) currently point to each heap object. The instant `refCount` drops to zero, the object reclaims deterministically on the spot—bringing predictable latency alongside one notorious structural blind spot: **reference cycles**.

You need: Garbage Collection Roots and Reachability.

## Immediate Reclamation and Cascading Drops

Every allocated object starts rooted by its creator (`rootRefs = 1`, `refCount = 1`). Whenever another object adds a directed reference edge `from -> to`, `to.refCount` increments by `1`; whenever an edge breaks or a root releases (`releaseRoot`), `refCount` decrements by `1`:

- **Deterministic Zero-Pause Freeing:** When `refCount` reaches `0`, the object cannot possibly have any incoming root or sibling pointer left. It frees immediately without waiting for a global heap scan!
- **Cascading Decays:** Reclaiming a dying parent MUST also break every outgoing reference edge it held, decrementing `refCount` on each child recursively (or via an iterative queue). A linked chain `root -> A -> B -> C` drops all three objects deterministically the microsecond `releaseRoot("A")` triggers `A -> B -> C`.

Skipping that outgoing cascade leaves orphaned subtrees stranded permanently with phantom `refCount >= 1`!

## The Circular Island Blind Spot

Now connect `A -> B` and `B -> A`, then release both external roots:
- `A` still holds `1` incoming reference (from `B`), so `A.refCount === 1`.
- `B` still holds `1` incoming reference (from `A`), so `B.refCount === 1`.

Neither object can ever hit `refCount === 0` through local count decrements alone, even though **zero roots can reach the island**! That is why production reference-counted runtimes (like CPython, Swift `weak`/`unowned`, and COM/Objective-C) pair reference counting with either **weak non-owning edges** or a **periodic cycle-detection trace** scanning live objects unreachable from active `rootRefs > 0` roots.

## What breaks in production

Parent-child tree nodes or doubly-linked LRU entries storing strong bidirectional references (`child.parent = parent` alongside `parent.children.push(child)`) leak gigabytes of RAM slowly across hours in reference-counted engines when cycle collectors are disabled or misconfigured—while missing cascade decrements on container teardown leaks entire object subtrees on every HTTP request.

## Common mistakes

- Forgetting to decrement `refCount` on all outgoing target objects when a dead object reaches `refCount === 0`, leaving detached child branches leaked forever.
- Treating `refCount > 0` as proof that an object is reachable from a root instead of scanning from active roots to spot self-sustaining `A <-> B` islands.
- Mutating `refCount` on duplicate edges indiscriminately or allowing `releaseRoot` to decrement below zero without rejecting double releases.

## In practice

Break cyclic parent/observer relationships with explicit weak references (`weakref.ref`, `Weak<T>`), never keep strong back-pointers in caches or event subscribers, and keep CPython's cyclic GC active (`gc.isenabled()`) unless you audit every container class cleanly for cycles.

## Check yourself

1. When `root -> A -> B -> C` drops `releaseRoot("A")`, in what order do reference counts hit zero and objects reclaim?
2. Why does `A <-> B` stay alive under pure reference counting even after every root pointer drops?
3. What leak occurs if a destructor frees an object with `refCount === 0` without walking and decrementing its outgoing pointer edges?
