On `set(key, value)`, scan the target bucket first—when the key already exists, update its stored value in place instead of pushing a second entry onto the chain.

---

Updating an existing key at index `idx` performs `idx + 1` comparisons, while inserting a brand-new key inspects all `chain.length` prior entries before appending.

---

Store buckets lazily in a `Map<number, BucketEntry[]>` rather than pre-allocating `100_000` empty arrays when `bucketCount` is large.
