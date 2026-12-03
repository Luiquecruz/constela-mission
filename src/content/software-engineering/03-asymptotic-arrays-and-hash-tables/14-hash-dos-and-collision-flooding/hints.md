Always check `seed !== null` rather than `if (seed)`, so a valid integer seed `0` runs keyed hashing instead of falling back to the vulnerable unseeded byte sum.

---

Store buckets lazily inside a `Map<number, string[]>` so large `bucketCount` configurations allocate lists only for buckets that receive keys.

---

When updating an existing key already inside a bucket chain at index `idx`, add `idx + 1` comparisons and do not append a duplicate entry.
