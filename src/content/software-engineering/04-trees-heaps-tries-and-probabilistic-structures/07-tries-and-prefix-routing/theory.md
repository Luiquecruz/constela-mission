# Tries and Prefix Routing Tables

Hash tables match entire keys in $O(1)$ average time, yet cannot list every active endpoint starting with `/api/v1/users/` without scanning all keys in the map. A **trie** (or **prefix tree**) factors shared leading characters into a shared rooted tree whose lookup cost $O(L)$ depends solely on key length `L`—not on whether the table holds `100` or `10,000,000` routes.

You need: Hash Collisions and Separate Chaining and Binary Search Trees and Linear Degradation.

## Separating Prefix Paths from Terminal Keys

In a trie, edges are labeled by individual characters from parent to child, and every node stores a map of child edges alongside an explicit `isTerminal` flag and associated route value:

- **Shared prefix reuse:** Inserting `"/api"` followed by `"/api/users"` creates nodes along `'/','a','p','i'`, marks `'i'` as terminal (`isTerminal = true`), and extends the remaining suffix from `'i'` without duplicating earlier prefix characters.
- **Exact match vs. prefix presence:** Checking `search("/ap")` traverses `'/', 'a', 'p'` cleanly, yet MUST report `found: false` because `'p'` has `isTerminal = false`. Checking `startsWith("/ap")` returns `true` whenever the prefix path reaches any live node (and the trie contains at least one key).

## Sorted Autocomplete and Node Pruning on Deletion

Generating top-`K` autocomplete suggestions walks down the tree along `prefix` and runs depth-first traversal visiting child edges in **code-point ordinal order**, halting immediately once `limit` terminal words are collected.

Deleting a key clears `isTerminal = false` at its final node and walks backward up the ancestor path removing any intermediate node that now has `isTerminal === false` and zero remaining children. Pruning prevents deleted routes from leaking unused trie nodes indefinitely, while stopping at any shared ancestor (`children.size > 0` or `isTerminal === true`) preserves active sibling routes safely.

## What breaks in production

Autocomplete engines and URL routers backed by naive tries often leak gigabytes of dead child maps after ephemeral feature flags or short-lived session routes are deleted without pruning empty branch nodes—or break security filters when an auth-prefix matcher forgets to check `isTerminal` and accidentally grants access to unregistered partial prefixes like `"/admin"`.

## Common mistakes

- Treating any existing prefix path (`node !== null`) as a complete key match during `search`, returning false hits for partial non-terminal prefixes like `"app"` when only `"apple"` was inserted.
- Unmarking `isTerminal` during `delete` without pruning orphaned leaf nodes upward, leaking empty ancestor chains across delete churn.
- Sorting autocomplete edges with locale-sensitive comparison (`localeCompare`) instead of deterministic code-point ordinal order across environments.

## In practice

Separate prefix queries (`startsWith`, `autocomplete`) from exact key lookups (`search` checking `isTerminal`), track `nodeCount` explicitly when pruning deleted branches, and cap autocomplete recursion/DFS limits to protect request threads against broad prefixes like `""` matching hundreds of thousands of keys.

## Check yourself

1. If a trie stores only `"router"` and `"routes"`, what do `search("route")` and `startsWith("route")` each return?
2. After inserting `"card"` and `"car"`, then deleting `"card"`, which nodes are pruned and which remain?
3. Why does lookup time inside a trie scale with query string length `L` rather than total stored keys `N`?
