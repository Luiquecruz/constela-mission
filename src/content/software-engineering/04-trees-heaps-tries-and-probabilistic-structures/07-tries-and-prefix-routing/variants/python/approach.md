1. Define `_TrieNode` with `children: dict[str, _TrieNode]`, `is_terminal: bool`, and `value: str | None`.
2. Implement `insert`, `search` (terminal-gated), and `starts_with`.
3. Implement iterative sorted DFS in `autocomplete` and ancestor-stack pruning in `delete`.
