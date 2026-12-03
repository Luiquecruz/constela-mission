Always clamp new capacity using `Math.Max(capacity + 1L, (long)Math.Floor(capacity * factor))` so `capacity = 1` grows properly when `factor = 1.5`.

---

Note that `policies == null` uses the default `[1.5, 2.0]`, whereas an explicit empty collection `Array.Empty<double>()` must throw `ArgumentException`.

---

Check `targetSize <= 1_000_000` and `initialCapacity` in `1..1_000_000` inside a single shared helper method.
