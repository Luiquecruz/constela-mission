When an incoming key shares only `commonLen > 0` leading characters with an existing edge `label`, split the old node into a parent (`label.slice(0, commonLen)`) re-indexed in the parent's map, attach the trimmed old node (`label.slice(commonLen)`), and either mark the split node terminal (`commonLen === remaining.length`) or add a second child for `remaining.slice(commonLen)`.

---

When deleting a key leaves a non-root non-terminal node with exactly 1 child, concatenate `node.label + child.label` on that sole child and re-link it directly under `node`'s parent (updating `nodeCount`).

---

In `longestPrefixMatch`, remember to match the full compressed `edge.label` at the current offset before descending into that child—never accept a partial edge match as reaching the child node.
