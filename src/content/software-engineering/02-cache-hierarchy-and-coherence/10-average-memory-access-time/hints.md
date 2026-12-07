Expand the nested AMAT formula from outside in using a running `reachProbability` starting at `1.0` for `levels[0]`.

---

Each cache level contributes `reachProbability * level.hitTimeNs` before updating `reachProbability *= level.missRate` for the next deeper tier.

---

After processing all cache levels, append `{ name: 'RAM', contributionNs: reachProbability * ramLatencyNs }` to `breakdown` and sum the contributions into `amatNs`.
