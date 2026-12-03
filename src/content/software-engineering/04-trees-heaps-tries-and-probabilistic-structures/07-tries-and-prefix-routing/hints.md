In `search(word)`, reaching the end of `word`'s character path is NOT sufficient—verify `node.isTerminal === true` before returning `found: true`.

---

During `delete(word)`, walk backward up the recorded `(parent, char, node)` trail and unlink `node` as long as `node !== root && !node.isTerminal && node.children.size === 0`, decrementing `nodeCount` on each pruned node.

---

Sort sibling keys by ordinal UTF-16 code units (`a < b ? -1 : a > b ? 1 : 0`) rather than `localeCompare` during `autocomplete`.
