Remember that every memory access pays the L1 lookup cost `l1HitNs`, so `totalLatencyNs = accesses * l1HitNs + lineTransfers * ramLatencyNs` (not `coalescedHits * l1HitNs`).

---

Check that `linkedNodeAddresses.length === itemCount` and detect sparse holes via `!(i in linkedNodeAddresses)` before simulating either trace.

---

For empty traversals (`itemCount === 0`), both `amatNs` values should be `0` and `speedupRatio` should be `1` cleanly without dividing by zero.
