Align upward using `checked` arithmetic (`int rem = value % alignment; return rem == 0 ? value : checked(value + (alignment - rem));`).

---

Remember to include `lineSizeBytes` when updating `structAlign` for fields with `IsolateLine == true` so tail padding rounds `TotalSize` to a multiple of `StructAlign`.

---

Use a `HashSet<string>` on `field.Name.Trim()` to detect duplicate field names cleanly.
