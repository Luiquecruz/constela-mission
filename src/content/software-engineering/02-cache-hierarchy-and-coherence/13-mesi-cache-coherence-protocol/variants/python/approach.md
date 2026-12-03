1. Validate `core_count >= 1`, `ops`, non-boolean core indices in bounds, and string `op` in `("read", "write")`.
2. Initialize `states = ["I"] * core_count` and zero counters.
3. On `"read"` when `"I"`, increment `bus_transactions`, flush any `"M"` peer (`writebacks += 1`), downgrade any `"E"` peer to `"S"`, and choose `"S"` or `"E"`.
4. On `"write"`, keep `"M"` and `"E -> M"` silent; otherwise increment `bus_transactions`, write back any `"M"` peer, invalidate all non-`"I"` peers, and set `states[core] = "M"`.
