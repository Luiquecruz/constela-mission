1. Validate `coreCount >= 1`, `ops`, non-null `CoreOp` entries, `0 <= Core < coreCount`, and `Op` in `("read", "write")`.
2. Initialize `states` to `"I"` for every core and zero counters.
3. On `"read"` when `"I"`, increment `busTransactions`, flush any `"M"` peer (`writebacks++`), downgrade any `"E"` peer to `"S"`, and set `"S"` or `"E"`.
4. On `"write"`, keep `"M"` and `"E -> M"` silent; otherwise increment `busTransactions`, write back any `"M"` peer, invalidate all non-`"I"` peers, and set `"M"`.
