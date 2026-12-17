Trace reachability from `roots` FIRST so disconnected cycles and unreachable garbage never participate in dominator intersection equations.

---

Use a virtual `'__SUPER_ROOT__'` node connecting into every root ID so multiple roots and shared cross-root objects collapse cleanly under one rooted dominator tree.

---

Sort output nodes by `b.retainedBytes - a.retainedBytes || compareOrdinal(a.id, b.id)`.
