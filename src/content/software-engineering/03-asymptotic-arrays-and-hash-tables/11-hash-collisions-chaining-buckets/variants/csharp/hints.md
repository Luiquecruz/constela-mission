In `Set(key, value)`, check every entry in the bucket chain first and overwrite an existing key in place rather than adding a duplicate record.

---

Use `Dictionary<int, List<(string Key, string Value)>>` so large `bucketCount` tables allocate buckets lazily only when keys land in them.

---

Remove an empty bucket list from the dictionary upon `Delete` so `NonEmptyBuckets` stays accurate.
