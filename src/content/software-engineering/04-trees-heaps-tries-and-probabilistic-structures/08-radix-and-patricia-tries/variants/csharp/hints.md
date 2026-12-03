When splitting `edge.Label` at `common > 0`, insert the split node under `edge.Label[0]`, trim `edge.Label = edge.Label[common..]`, attach it under `splitNode.Children[edge.Label[0]]`, and handle the suffix or split-node terminal state.

---

On `Delete`, merge a non-root non-terminal node with 1 child by setting `onlyChild.Label = node.Label + onlyChild.Label` directly into `parent.Children[onlyChild.Label[0]]`.

---

Use `path.AsSpan(offset).StartsWith(edge.Label, StringComparison.Ordinal)` or index substring checks in `LongestPrefixMatch`.
