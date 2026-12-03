Track outgoing children in a `HashSet<string>` (`StringComparer.Ordinal`) and cascade decrements via `Queue<string>` when `refCount` drops to zero.

---

Sort `DetectLeakedCycles()` using `StringComparer.Ordinal` rather than culture-sensitive string comparison.

---

Loop over `_live.Values` directly to accumulate `LiveBytes` and `LeakedBytes` cleanly without LINQ `.Sum()`.
