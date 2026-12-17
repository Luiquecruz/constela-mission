Implement a compressed `RadixTree` routing map in TypeScript:

- `insert(key: string, value: string): void`
  - Rejects empty/non-string `key` or non-string `value`.
  - Stores values on compressed edges indexed by `edge.label[0]`, splitting edges cleanly at the longest common prefix when inserting diverging suffixes or shorter prefix keys. Updates value in place if `key` already exists.
- `get(key: string): { found: boolean; value: string | null }`
  - Rejects empty/non-string `key`; returns `{ found: true, value }` only when exact `key` reaches a terminal node.
- `longestPrefixMatch(path: string): { matchedKey: string | null; value: string | null }`
  - Rejects non-string `path`; traverses compressed edges fully matched along `path` and returns the deepest terminal prefix `{ matchedKey, value }` (or `{ matchedKey: null, value: null }` if none).
- `delete(key: string): boolean`
  - Rejects empty/non-string `key`. Clears terminal marker if present, deletes dead leaves, and merges any non-root non-terminal node left with exactly `1` child back into `node.label + child.label`.
- `stats(): { size: number; nodeCount: number; compressedEdges: number }` (`nodeCount` includes root `1`; `compressedEdges` counts nodes/edges with `label.length > 1`).
