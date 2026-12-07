Set `marked.add(neighbor)` right before pushing `neighbor` into the worklist so circular chains `A -> B -> A` or self-loops `A -> A` never enqueue twice.

---

Use a fresh `marked` set (or reset `marked = false` on survivors) inside every `collect()` call so objects removed from roots since the previous cycle are properly swept.

---

Sort `reclaimedIds` and `liveIds()` using ordinal code-point ordering.
