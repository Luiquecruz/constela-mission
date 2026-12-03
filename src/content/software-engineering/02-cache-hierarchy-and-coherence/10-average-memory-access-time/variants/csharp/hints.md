Use a running `double reach = 1.0` starting at `levels[0]`, adding `reach * level.HitTimeNs` before updating `reach *= level.MissRate`.

---

Validate finite numbers with `double.IsFinite(...)` so `double.NaN` and `double.PositiveInfinity` are rejected cleanly.

---

Append `new LatencyContribution("RAM", reach * ramLatencyNs)` after the loop and return the sum of all contributions as `AmatNs`.
