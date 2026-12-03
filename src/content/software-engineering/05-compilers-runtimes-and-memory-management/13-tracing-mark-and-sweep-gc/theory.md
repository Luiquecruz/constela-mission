# Tracing Garbage Collection: Mark and Sweep

Reference counting struggles with circular object graphs because it looks only at immediate incoming neighbors. **Tracing garbage collection** solves circular islands completely by ignoring local reference counts and answering one global question instead: starting from active **GC roots**, which objects can actually be reached?

You need: Reference Counting and Circular Reference Leaks.

## Phase 1: Cycle-Safe Reachability Marking

During the **Mark** phase, the collector walks every directed reference pointer outward starting from the root set using an explicit **tri-color abstraction**:

- **White (`marked = false`):** Candidate garbage objects not yet visited. Every live heap object starts White at the beginning of a cycle.
- **Grey (`in worklist`):** Discovered reachable objects whose outgoing reference edges still wait to be scanned.
- **Black (`marked = true` and scanned):** Confirmed reachable objects whose outgoing edges are already processed.

Critically, a neighbor transitions from White to marked **immediately before entering the worklist**. Because already-marked objects are never pushed again, cyclic topologies like `A -> B -> A` or self-loops `A -> A` terminate strictly in $O(|V| + |E|)$ time without infinite recursion! Using an iterative heap worklist also prevents native stack overflow when marking million-node linked lists.

## Phase 2: Sweeping and Resetting Mark Bits

Once the grey worklist drains completely, reachability proof is finished:

- Every object still **White** (`marked = false`) belongs either to dead disconnected branches or unreachable cyclic islands—none can ever be named by running threads again.
- The **Sweep** pass scans heap slots, frees every White object (`reclaimedBytes`), clears dead references cleanly, and **resets all surviving Black mark bits back to White (`false`)** so future collections detect newly orphaned survivors cleanly!

## What breaks in production

Naive mark implementations using recursive DFS instead of an explicit iterative heap worklist crash production workers with stack overflow whenever scanning deep singly-linked queues or long parent chains—while forgetting to reset mark bits after sweeping causes subsequent GC cycles to treat previously live objects as permanently marked even after roots drop them, causing an unbounded memory leak!

## Common mistakes

- Checking or setting the visited `marked` flag only when popping from the worklist (or forgetting to check before pushing), leading to duplicate enqueues or infinite loops on cyclic object graphs.
- Leaving `marked = true` set on surviving objects after the sweep finishes, so objects later removed from roots stay alive permanently on the next collection pass.
- Running recursive marking on the thread call stack instead of using an explicit iterative queue or stack.

## In practice

Tracing mark-and-sweep collectors form the foundation of V8's major heap collector, Go's concurrent tri-color GC, CPython's cyclic detector, and the .NET CLR's Tenured (`Gen 2`) collector—frequently paired with **Mark-Compact** sliding compaction when heap free space fragments over long uptimes.

## Check yourself

1. Why does marking an object immediately upon enqueueing it into the grey worklist stop cyclic graphs `A <-> B` from looping infinitely?
2. What silently goes wrong on the *second* GC cycle if the sweep pass frees unmarked objects without resetting surviving objects back to `marked = false`?
3. Why should marking algorithms in production runtimes avoid recursive DFS calls across user object graphs?
