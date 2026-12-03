Filter strictly to the reachable subgraph from `roots` BEFORE running fixed-point set intersection so unrooted garbage islands never produce empty predecessor sets.

---

Iterate dominator intersection in reverse post-order (anchored at virtual root `0`) for immediate convergence even on cyclic subgraphs.

---

Reject `bool` values when validating `size_bytes` (`isinstance(v, bool)`).
