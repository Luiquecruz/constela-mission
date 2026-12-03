# Hash Collisions and Separate Chaining

Even an ideal uniform hash maps distinct keys onto the same bucket far sooner than intuition suggests—the **birthday paradox** guarantees collisions once roughly $\sqrt{M}$ keys enter an $M$-bucket table. **Separate chaining** resolves collisions cleanly by storing a per-bucket sequence of `(key, value)` entries whenever hashes collide.

You need: Non-Cryptographic Hash Functions and Dispersion and Linked Lists and Pointer Chasing.

## Bucket Indexing, Updates, and Chain Comparisons

Given `bucketCount` buckets and unsigned 32-bit FNV-1a (`fnv1a32(key) % bucketCount`), each operation inspects only one target bucket:

- **`set(key, value)`:** Scans entries in the bucket from index `0`. If `key` already exists at position `idx`, updates its value in place without increasing `size` and returns `idx + 1` comparisons. Otherwise appends `(key, value)`, increments `size`, and returns the prior chain length (the number of keys inspected before concluding `key` was new—`0` on an empty bucket).
- **`get(key)`:** Scans the target bucket comparing each key. Returns `{ found: true, value, comparisons: idx + 1 }` on match, or `{ found: false, value: null, comparisons: bucket.length }` after exhausting the chain.
- **`delete(key)`:** Removes the matching key if found, decrements `size`, and returns `true`; otherwise returns `false`.

## Cache Cost of Chaining vs. Load Factor

With a well-mixed hash function and `size = N` keys across `M` buckets (**load factor** $\alpha = N / M$), expected chain length stays $\alpha$, so average lookup costs $\approx 1 + \alpha / 2$ comparisons. Keeping $\alpha \le 1.0$ ensures most chains have length `0`, `1`, or `2`. However, allocating separate heap nodes per chain entry causes pointer chasing when chains lengthen, which is why modern runtimes often pack collision chains inside flat array-backed index arrays or switch buckets cleanly when load spikes.

## What breaks in production

In-memory session caches, router maps, and aggregation dictionaries backed by naive chaining fail silently in two ways: either failing to update duplicate keys in place on `set`—causing memory to balloon endlessly while `get` always reads stale initial values—or never tracking `maxChainLength`, masking localized bucket hotspots that drive P99 request time linear while overall `loadFactor` looks harmless.

## Common mistakes

- Appending a duplicate `(key, value)` entry on `set` instead of updating the existing matching key in place, leaving `size` inflated and stale entries shadowing newer writes.
- Counting `0` comparisons when updating an existing key at index `0` instead of `idx + 1` (since comparing that key itself took `1` equality check).
- Eagerly allocating `bucketCount` empty heap lists up front even when `bucketCount` is `100,000` and only a dozen keys are inserted, wasting megabytes of baseline RAM.

## In practice

Deduplicate keys strictly on every `set`, use lazy or packed contiguous bucket arrays to minimize heap fragmentation, and export `maxChainLength` alongside `loadFactor` in telemetry so uneven hash dispersion is caught long before threads stall scanning skewed buckets.

## Check yourself

1. Why does updating an existing key at bucket index `2` take `3` comparisons while inserting a brand-new key into a `2`-entry bucket takes `2` comparisons?
2. Why does separate chaining continue functioning even at `loadFactor > 1.0` while open addressing cannot?
3. What memory and correctness bugs arise if `set(key, val)` appends instead of overwriting duplicate keys?
