Implement a character-indexed `PrefixTrie` class mapping non-empty strings to string values in TypeScript:

- Read-only getters: `size: number` (stored terminal keys) and `nodeCount: number` (`1` for root when empty).
- `insert(word: string, value: string): void`
  - Rejects non-string or empty `word` (`word.length === 0`), or non-string `value`.
  - Creates missing intermediate nodes (incrementing `nodeCount`), marks target `isTerminal = true`, and updates `value` in place if `word` already existed without changing `size`.
- `search(word: string): { found: boolean; value: string | null }`
  - Rejects empty/non-string `word`; returns `{ found: true, value }` ONLY when the path exists AND `node.isTerminal` is `true`.
- `startsWith(prefix: string): boolean`
  - Rejects non-string `prefix`; returns `false` when trie is empty (`size === 0`), otherwise checks whether `prefix` exists in the trie.
- `autocomplete(prefix: string, limit = 10): string[]`
  - Rejects non-string `prefix` or invalid `limit` (must be non-negative safe integer).
  - Returns up to `limit` matching terminal keys starting with `prefix` in ordinal code-point sorted order.
- `delete(word: string): boolean`
  - Rejects empty/non-string `word`. Clears terminal state if present, decrements `size`, prunes orphaned non-terminal nodes with zero children up toward root (keeping root), and returns `true`; otherwise `false`.
