# Challenge: Bloom-Guarded LRU Cache

Implement `BloomLruCache` combining a bounded **LRU cache**, a bit-packed **Bloom filter** using Kirsch-Mitzenmacher double hashing, and an authoritative key-value **backing store**:

1. **Construction (`config`, `backingStore`)**:
   - Validate `capacity` (`1..100,000`), `bitCount` (`8..1,000,000`), and `hashCount` (`1..16`), plus a non-null `backingStore` dictionary/object.
   - Clone initial entries into the internal backing store and index every initial key in the bit-packed Bloom filter (`ceil(bitCount / 8)` bytes) via seeded 32-bit FNV-1a + Murmur3 `fmix32` double hashing (`h1`, `h2 | 1`).

2. **Reads (`get(key)`)**:
   - Validate `key` is a string.
   - If `key` is in the LRU cache: promote to MRU, increment `lruHits`, return `{ found: true, value, source: "lru" }`.
   - Else if any Bloom bit for `key` is `0`: increment `bloomRejects`, return `{ found: false, value: null, source: "bloom-reject" }`.
   - Else query the backing store (`storeReads++`):
     - If present: insert into LRU (evicting the least recently used entry first and incrementing `evictions` when full) and return `{ found: true, value, source: "store" }`.
     - If absent: increment `falsePositives` and return `{ found: false, value: null, source: "false-positive-miss" }`.

3. **Writes (`put(key, value)`)**:
   - Validate `key` and `value` are strings.
   - Write `key -> value` to the backing store, set `key`'s bits in the Bloom filter, and upsert `key` as MRU in the LRU cache (evicting the oldest LRU entry only when admitting a new key at capacity).

4. **Telemetry (`stats()`)**:
   - Return `{ lruSize, capacity, lruHits, bloomRejects, storeReads, falsePositives, evictions }`.
