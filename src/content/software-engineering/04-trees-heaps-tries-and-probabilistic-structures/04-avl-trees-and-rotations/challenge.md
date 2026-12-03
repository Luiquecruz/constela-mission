Implement a self-balancing `AvlTree` class for unique safe integers in TypeScript:

- `insert(key: number): { inserted: boolean; rotations: Array<'left' | 'right'> }`
  - Rejects non-safe-integer `key`.
  - If `key` already exists, makes no changes and returns `{ inserted: false, rotations: [] }`.
  - Otherwise inserts `key`, updates node heights bottom-up, rebalances any node with `|balance| > 1` using:
    - LL (`balance > 1 && key < node.left.key`): rotate right (`['right']`)
    - RR (`balance < -1 && key > node.right.key`): rotate left (`['left']`)
    - LR (`balance > 1 && key > node.left.key`): rotate `node.left` left then `node` right (`['left', 'right']`)
    - RL (`balance < -1 && key < node.right.key`): rotate `node.right` right then `node` left (`['right', 'left']`)
- `contains(key: number): boolean` — rejects non-safe-integer `key`.
- `inOrder(): number[]` — returns keys in ascending sorted order.
- `height(): number` — returns tree height (`0` when empty).
- `isBalanced(): boolean` — checks `|height(left) - height(right)| <= 1` at every node.
- Read-only `size: number`.
