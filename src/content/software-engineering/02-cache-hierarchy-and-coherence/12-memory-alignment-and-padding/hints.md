To align `cursor` upward to any positive integer `alignment`, use `Math.ceil(cursor / alignment) * alignment` (or integer arithmetic `(cursor + alignment - 1) - ((cursor + alignment - 1) % alignment)` for large safe integers).

---

Remember to track `structAlign` as the maximum `effectiveAlign` seen across all fields—including `lineSizeBytes` when `isolateLine` is `true`—and round `totalSize` up to a multiple of `structAlign` at the end.

---

Track seen trimmed field names in a `Set<string>` to reject duplicate names, and compute `paddingBytes` as `totalSize - totalPayloadBytes`.
