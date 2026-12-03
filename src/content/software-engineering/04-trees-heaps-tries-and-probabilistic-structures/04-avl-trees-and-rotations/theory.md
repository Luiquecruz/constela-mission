# AVL Trees and Height-Balanced Rotations

An **AVL tree** repairs binary-search skew immediately as the stack unwinds after each insertion. Every node caches its subtree `height` and checks `balanceFactor = height(left) - height(right)`: whenever `|balanceFactor| > 1`, one or two constant-time pointer rotations restore invariant balance `<= 1` while keeping in-order sorted key sequence intact.

You need: Binary Search Trees and Linear Degradation.

## Balance Factors and the Four Rotation Shapes

Updating node heights bottom-up (`height = 1 + max(leftHeight, rightHeight)`) reveals four exact imbalance shapes:

- **Left-Left (`balance > 1` and `key < node.left.key`):** One **right rotation** lifts `node.left` into the subtree root (`rotations = ['right']`).
- **Right-Right (`balance < -1` and `key > node.right.key`):** One **left rotation** lifts `node.right` into the subtree root (`rotations = ['left']`).
- **Left-Right (`balance > 1` and `key > node.left.key`):** The left child leans inward right; rotate `node.left` **left** first so the kink aligns outward, then rotate `node` **right** (`rotations = ['left', 'right']`).
- **Right-Left (`balance < -1` and `key < node.right.key`):** The right child leans inward left; rotate `node.right` **right** first, then rotate `node` **left** (`rotations = ['right', 'left']`).

Because any imbalance after a single insertion is resolved at the lowest unbalanced ancestor along the insertion path, inserting `1,000,000` strictly monotonic timestamps guarantees `height <= 29` instead of `1,000,000`.

## Recomputing Heights Bottom-Up Around Rotations

During every left or right rotation between old root `y` and promoted child `x`, `y`'s height must update *first* before `x`'s height, because `y` drops below `x`! Recomputing `x` before `y` leaves stale heights cached on `x`, corrupting ancestor balance factors higher up the path and misdiagnosing future insertions across neighboring subtrees.

Duplicate keys present another subtle trap: if an inserted key already matches an existing node, the implementation must return cleanly without incrementing `size`, altering subtree pointers, or triggering unnecessary rotations along the recursion unwind.

## What breaks in production

Ordered in-memory interval caches and sorted routing tables that implement AVL insertion without handling Left-Right / Right-Left zig-zag double rotations silently flip subtree pointers in a tight infinite or unbalanced loop—leaving `contains()` missing existing keys directly after rotation or crashing recursive queries under skewed key streams.

## Common mistakes

- Applying a single right or left rotation to a zig-zag (`LR` or `RL`) imbalance, leaving the child leaning the opposite direction so the tree remains skewed past `|balance| <= 1`.
- Updating heights on the promoted child node *before* updating the demoted former root node during a rotation, corrupting upward balance checks.
- Mutating `size` or emitting phantom rotations when attempting to insert a duplicate key already present in the tree.

## In practice

Compute heights bottom-up via `updateHeight(demoted)` followed by `updateHeight(promoted)`, test all four rotation cases (`LL`, `RR`, `LR`, `RL`) explicitly alongside monotonic streams (`1..N` and `N..1`), and verify `isBalanced()` across the entire tree in unit assertions.

## Check yourself

1. Why does a single right rotation fail to fix a `[30, 10, 20]` Left-Right zig-zag imbalance?
2. After `rotateRight(y)` elevates `x = y.left`, why must `y.height` be recalculated before `x.height`?
3. When inserting a duplicate key into an AVL tree, what should happen to tree `size` and rotations?
