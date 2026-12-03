When `balance > 1 and key > node.left.key` (Left-Right case), rotate `node.left` left first, then rotate `node` right, recording `["left", "right"]`.

---

Always update the demoted node's height before the promoted node's height inside `_rotate_left` and `_rotate_right`.

---

Guard `key` against `bool` in Python with `isinstance(key, bool)`.
