# Red-Black Tree Invariants and Black Height

AVL trees keep subtrees strictly balanced within height difference `1`, which guarantees the tightest binary search depth at the cost of extra rotations along the path to the root. **Red-Black trees** relax height balance cleanly by encoding a 2-3-4 B-tree structure into one color bit per node (`RED` or `BLACK`), capping height at `2 * log2(N + 1)` while slashing write rotations.

You need: AVL Trees and Rebalancing Rotations.

## The Five Red-Black Invariants

Every Red-Black tree enforces five local structural rules across all nodes and implicit null leaf sentinels (`NIL`):

1. **Color property:** Every node is either `RED` or `BLACK`.
2. **Root property:** The root node is always `BLACK`.
3. **Leaf sentinel property:** Every null (`NIL`) leaf pointer counts as `BLACK`.
4. **No double-red property:** A `RED` node never has a `RED` child (two consecutive reds on any root-to-leaf path are forbidden).
5. **Uniform black-height property:** Every simple path from any node `x` down to its descendant `NIL` leaves crosses the **exact same count of `BLACK` nodes** (**black height** `bh(x)`).

From Rules 4 and 5, the shortest possible root-to-leaf path is pure `BLACK` (`bh` nodes), while the longest alternates `BLACK` and `RED` (`2 * bh` nodes). Because black nodes alone cannot be outnumbered beyond 2×, total tree height never exceeds `2 * log2(N + 1)`, guaranteeing $O(\log N)$ lookup, insert, and delete even on strictly sorted streams.

## Recoloring vs. Rotations on Insertion

Every newly inserted key enters as `RED` so `black-height` stays unchanged immediately. If its parent is `BLACK`, insertion finishes instantly with **zero** fixes. Only when a `RED` parent clashes (**red-red violation**) does the tree inspect the parent's sibling (**uncle**):

- **Red uncle:** Push blackness downward by flipping parent and uncle to `BLACK` and grandparent to `RED` (**recoloring**, zero structural rotations), then repeat upward if needed.
- **Black uncle:** Resolve with one single rotation (outer alignment) or one double rotation (zig-zag alignment) plus color flip—ending insertion immediately with **at most two structural rotations total**.

## What breaks in production

Developers rolling custom Red-Black structures in kernels or embedded engines commonly skip enforcing the root-must-be-black rule or forget updating parent pointers during rotations. A missing rotation link silently detaches entire key ranges, while failing to fix black-height after deletion violates the `2 * log2(N + 1)` bound gradually—leading to silent data loss or slow linear-time lookups months into process uptime.

## Common mistakes

- Allowing a `RED` parent to keep a `RED` child without fixing via uncle recoloring or rotation, breaking the `2 * log2(N + 1)` maximum height guarantee.
- Coloring newly inserted leaf nodes `BLACK` instead of `RED`, immediately breaking the equal black-height invariant on every single insertion path.
- Treating every Red-Black violation with rotations when a `RED` uncle is repaired in $O(1)$ purely by flipping colors with zero pointer rotations.

## In practice

Prefer tested standard-library Red-Black implementations (`SortedDictionary`, Linux `struct rb_root`, C++ `std::map`) rather than hand-rolling rotation and deletion fixup logic. When writing lock-protected ordered indexes with heavy write/delete churn, Red-Black trees keep lock hold times predictable by bounding mutations to at most 2–3 rotations.

## Check yourself

1. Why does forbidding two consecutive `RED` nodes alongside uniform `black-height` prove `height <= 2 * log2(N + 1)`?
2. Why does a new node always start colored `RED` rather than `BLACK` before fixup?
3. When fixing a red-red violation whose uncle is `RED`, how many pointer rotations are needed?
