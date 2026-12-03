Check `IcState == "megamorphic"` before checking `shapes.Contains(ev.Shape)` so a call site never falls back to cheap inline hit costs after degrading to megamorphic.

---

Use `double.IsFinite` to reject `NaN` and `Infinity` on latencies and penalties cleanly.

---

Pay the current execution tier cost before checking `hotness >= threshold` so compilation applies starting on subsequent invocations.
