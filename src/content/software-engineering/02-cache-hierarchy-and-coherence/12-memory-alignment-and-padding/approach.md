1. Validate `lineSizeBytes`, non-empty non-sparse `fields`, unique non-empty names, positive `size`, power-of-two `align`, and boolean `isolateLine`.
2. Track `cursor`, `structAlign`, and `payloadBytes`, advancing `cursor` to the next multiple of `effectiveAlign` (`max(align, lineSizeBytes)` when `isolateLine` is true).
3. Record `{ name, offset, size, cacheLine }` where `cacheLine = Math.floor(offset / lineSizeBytes)`.
4. Compute `totalSize` by rounding final `cursor` up to `structAlign`, then `paddingBytes = totalSize - payloadBytes`.
