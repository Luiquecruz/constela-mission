1. Create a `TrieNode` class/interface with `children: Map<string, TrieNode>`, `isTerminal: boolean`, and `value: string | null`, plus a root initialized with `nodeCount = 1`.
2. Implement `insert`, `search` (requiring `isTerminal`), and `startsWith` (returning `false` when `size === 0`).
3. Implement `autocomplete` using ordinal code-point sorted DFS capped at `limit`, and `delete` with bottom-up orphan pruning updating `nodeCount`.
