Use a `HashSet<string>` so duplicate key upserts skip rehash checks cleanly without changing `UniqueKeys`.

---

Check `while ((double)(sizeBefore + 1) / capacity > config.MaxLoadFactor)` before adding the new key to `seen` so `TotalRehashedEntries` counts existing keys only.

---

Validate `keys` non-null, every key element non-null, `InitialCapacity` in `1..100_000`, `MaxLoadFactor` in `(0, 1]`, and `GrowthFactor > 1`.
