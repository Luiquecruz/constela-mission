Compute reachability first with iterative DFS so dead cyclic islands don't skew dominator set intersections.

---

Use integer node indices (`0` = `SUPER_ROOT`, `1..n` = reverse post-order reachable nodes) with `HashSet<int>` intersections so fixed-point convergence is fast and clean.

---

Sort output using `RetainedBytes` descending then `StringComparer.Ordinal` without LINQ aggregates.
