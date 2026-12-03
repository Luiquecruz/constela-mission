# Radix Trees and Patricia Tries

A character-by-character trie wastes memory whenever routes diverge slowly: storing `"/api/v2/telemetry/ingest"` allocates 24 separate node objects even when no sibling shares any mid-path branch. A **radix tree** (or compressed **Patricia trie**) collapses single-child chains into a single multi-character edge, slashing node allocations and pointer hops dramatically.

You need: Tries and Prefix Routing Tables.

## Path Compression and Edge Splitting

Every child edge in a radix tree carries a non-empty string `label` instead of a single character, indexed inside its parent map by `label[0]`. Three insertion scenarios cover all topologies:

- **No matching leading character:** Attach a brand-new leaf holding the entire remaining suffix as its edge `label`.
- **Full edge match:** Step cleanly past `edge.label` and recurse/iterate onto the remaining suffix (or mark existing node terminal if no suffix remains).
- **Partial prefix overlap (Split):** When inserting `"romanus"` against an edge `"romane"`, they share `"roman"` (`5` characters). Split `"romane"` into parent `"roman"` (`isTerminal = false`) with two children: `"e"` (keeping old subtree/value) and `"us"` (new terminal node). If the inserted key itself ends at the split point (`"rom"` against `"romane"`), mark the split node itself terminal cleanly.

## Longest-Prefix Routing and Post-Delete Merging

HTTP routers and IP CIDR forwarding tables query `longestPrefixMatch(path)` by walking matching multi-character edges down the tree and recording the deepest node where `isTerminal === true`. Querying `"/api/v1/users/42"` returns `"/api/v1/users"` in just two or three edge comparisons rather than hashing every substring.

When deleting a key reverses a branch split—leaving an internal non-terminal node with **exactly one** remaining child—merge that child back upward into `parentEdge + childEdge` (`"roman" + "e" -> "romane"`), preserving maximal path compression forever.

## What breaks in production

API gateways, DNS resolvers, and Redis key-indexing modules using custom radix routers frequently suffer subtle routing blackouts right after edge splitting or hot route removal: failing to split edges when a new shorter prefix arrives silently drops routes like `"/v1"` underneath `"/v1/health"`, while forgetting to coalesce single-child chains after route deregistration turns a compact radix tree back into an uncompressed sparse trie over uptime.

## Common mistakes

- Failing to split an existing compressed edge (`"romane"`) when a new key shares only a partial prefix (`"romanus"` or `"rom"`), overwriting sibling routes or breaking lookups.
- Rebinding a split edge under the wrong map key after slicing its suffix instead of keying by `newEdge.label[0]`.
- Leaving non-terminal single-child nodes unmerged after deletion instead of concatenating `node.label + child.label` cleanly back onto the single child.

## In practice

Key child edges strictly by `edge.label[0]`, separate compressed-edge splitting carefully for both diverging suffixes and exact prefix substrings, update `longestPrefixMatch` only when crossing terminal nodes, and run delete-time single-child merging to keep memory usage tight under dynamic churn.

## Check yourself

1. If a radix tree stores `"romane"` and you insert `"romulus"`, which edges exist after the split?
2. After inserting `"rom"` into a tree holding `"romane"`, why does `longestPrefixMatch("roman")` return `"rom"` rather than `"romane"`?
3. When deleting `"romanus"` leaves non-terminal `"roman"` with only one child `"e"`, what does post-delete compaction produce?
