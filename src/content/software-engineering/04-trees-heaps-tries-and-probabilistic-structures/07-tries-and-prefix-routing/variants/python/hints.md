In `search(word)`, verify `node.is_terminal` is `True` before reporting `"found": True` so non-terminal shared prefixes do not match accidentally.

---

On `delete(word)`, pop along the ancestor stack removing child entries whenever `not node.is_terminal and not node.children`, decrementing `_node_count`.

---

Reject `bool` values on `limit` via `isinstance(limit, bool)`.
