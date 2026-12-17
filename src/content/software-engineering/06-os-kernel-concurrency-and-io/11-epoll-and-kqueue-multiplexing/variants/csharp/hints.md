Maintain a `Dictionary<int, FdEntry>` mapping `fd` to `{ Fd, TriggerMode, UnreadBytes, EdgeArmed }`.

---

Avoid LINQ `.Count(pred)` or `.Sum()` on `Stats()`—compute `readyCount` with a simple `foreach` loop over `_entries.Values`, and sort eligible entries with `List<FdEntry>.Sort((a, b) => a.Fd.CompareTo(b.Fd))`.

---

Disarm `EdgeArmed = false` only for entries included in the sliced `delivered` array (`0 .. Math.Min(maxEvents, eligible.Count)`), leaving unreturned edge-triggered descriptors ready for the next `Wait` call.
