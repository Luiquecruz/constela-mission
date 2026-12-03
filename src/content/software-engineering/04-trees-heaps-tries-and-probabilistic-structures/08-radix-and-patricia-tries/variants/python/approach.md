1. Represent `_RadixNode(label, is_terminal, value)` with `children` keyed by `child.label[0]`.
2. Implement `insert` handling missing edge, full edge traversal, exact upsert, and partial-prefix edge splitting.
3. Implement `get`, `longest_prefix_match`, `delete` (leaf cleanup and single-child edge compaction), and `stats`.
