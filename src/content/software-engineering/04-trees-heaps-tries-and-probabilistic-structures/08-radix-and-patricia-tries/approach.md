1. Model `RadixNode` with `label`, `children` keyed by first character, `isTerminal`, and `value`, with root `label = ''` and `nodeCount = 1`.
2. Implement `insert` handling no-edge insert, full-edge descent, exact-node upsert, and partial-prefix edge splitting.
3. Implement `get`, `longestPrefixMatch` (full-edge matching + recording deepest terminal match), `delete` (leaf pruning + single-child merging), and `stats`.
