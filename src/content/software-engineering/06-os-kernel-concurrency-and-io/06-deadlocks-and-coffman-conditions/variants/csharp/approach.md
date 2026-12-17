## Wait-For Graph Representation

With `owners` mapping `lockId -> threadId` and `waitingOn` mapping `threadId -> lockId`, walking from any blocked thread moves deterministically via `curr -> waitingOn[curr] -> owners[waitLock]`. Storing step indices in `Dictionary<string, int>` catches any cycle on the exact repeated node.

## Canonical Cycle Normalization

Rotate the slice `path[idx..]` so its minimum `string.CompareOrdinal` element is first, then deduplicate cycles across all blocked threads using `\0`-joined keys (or element-by-element sequence comparison) and sort deterministically.

## Enforcing Total Lock Order

When `enforceLockOrder` is `true`, iterating over `heldLocks[threadId]` and rejecting `string.CompareOrdinal(lockId, held) <= 0` prevents any cycle in the wait-for graph by breaking Coffman's circular-wait condition.
