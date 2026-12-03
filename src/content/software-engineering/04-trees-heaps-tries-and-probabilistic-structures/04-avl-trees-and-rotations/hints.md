Watch out for zig-zag imbalances (`LR` and `RL`): when `balance > 1 && key > node.left.key`, rotate `node.left` left FIRST before rotating `node` right (recording `['left', 'right']`).

---

Inside both `rotateLeft(node)` and `rotateRight(node)`, recalculate `updateHeight(demotedNode)` before `updateHeight(promotedNode)` so heights stay exact upward.

---

Return `{ inserted: false, rotations: [] }` immediately when `key` already matches an existing node's key without mutating tree links or `size`.
