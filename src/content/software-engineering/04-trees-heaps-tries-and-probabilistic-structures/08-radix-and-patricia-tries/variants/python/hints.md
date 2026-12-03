Split an existing edge whenever `0 < common < len(edge.label)`: attach a split node under `edge.label[:common]`, update `edge.label = edge.label[common:]`, and insert either at the split node or as a second child.

---

On `delete`, merge any non-root non-terminal node left with 1 child by prepending `node.label` onto `only_child.label` and linking `only_child` directly into `parent`.

---

Always require `path.startswith(edge.label, offset)` inside `longest_prefix_match` rather than advancing past partial overlaps.
