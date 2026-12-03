Filter every snapshot down to nodes reachable from `roots` BEFORE computing `netHeapGrowthBytes`, `consecutiveGrowthTicks`, tag byte sums, or dominator retained sizes.

---

Static caches with zero net growth across snapshots (`netGrowthBytes <= 0` or `growthTicks === 0`) never satisfy `minNetGrowthBytes` and `minGrowthTicks` and stay out of `suspectTags` and `topRetainers`.

---

Compute `initialRetained = snapshot0Retained.get(id) ?? 0` when evaluating `retainedGrowthBytes` for nodes present in the final snapshot.
