1. Validate `fields`, `lineSizeBytes`, unique trimmed names, positive `Size`, and power-of-two `Align`.
2. Track `cursor`, `structAlign`, and `payloadBytes`, advancing `cursor` to `effectiveAlign` (`Math.Max(field.Align, lineSizeBytes)` when `IsolateLine` is true).
3. Record each `PlacedField` with `CacheLine = offset / lineSizeBytes`.
4. Round final `cursor` up to `structAlign` with `checked` math and subtract `payloadBytes` to yield `PaddingBytes`.
