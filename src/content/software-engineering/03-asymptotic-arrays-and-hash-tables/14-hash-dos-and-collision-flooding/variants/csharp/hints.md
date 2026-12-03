Check `config.Seed is null` via nullable `uint?` so `Seed: 0u` runs keyed hashing rather than being confused with missing seeding.

---

Use `Dictionary<int, List<string>>` for lazy bucket allocation when `BucketCount` is large.

---

Wrap 32-bit `uint` shifts and multiplications inside `unchecked { ... }` so overflow wraps cleanly modulo 2^32.
