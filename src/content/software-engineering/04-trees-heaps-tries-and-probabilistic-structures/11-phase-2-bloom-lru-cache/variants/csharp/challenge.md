# Challenge: Bloom-Guarded LRU Cache

Implement `BloomLruCache` in C# using a bounded **LRU cache** (`Dictionary<string, LinkedListNode<(string Key, string Value)>>` + `LinkedList`), a bit-packed **Bloom filter** (`byte[]`), and a cloned key-value **backing store**:

1. **Records & Types**:
   - `BloomLruConfig(int Capacity, int BitCount, int HashCount)`
   - `CacheLookupResult(bool Found, string? Value, string Source)`
   - `BloomLruStats(int LruSize, int Capacity, int LruHits, int BloomRejects, int StoreReads, int FalsePositives, int Evictions)`

2. **Construction (`BloomLruCache(BloomLruConfig config, IDictionary<string, string> backingStore)`)**:
   - Validate non-null `config` and `backingStore`, `Capacity` (`1..100,000`), `BitCount` (`8..1,000,000`), and `HashCount` (`1..16`).
   - Clone all non-null key-value entries into the internal backing store and index every initial key in the bit-packed Bloom filter using UTF-8 FNV-1a + Murmur3 `fmix32` double hashing (`h1`, `h2 | 1`, `ulong` modular arithmetic).

3. **Reads (`CacheLookupResult Get(string key)`)**:
   - Validate non-null `key`.
   - If `key` is in the LRU cache: move its linked-list node to the MRU front, increment `_lruHits`, return `new CacheLookupResult(true, value, "lru")`.
   - Else if any Bloom bit for `key` is `0`: increment `_bloomRejects`, return `new CacheLookupResult(false, null, "bloom-reject")`.
   - Else query the backing store (`_storeReads++`):
     - If found: insert into LRU (evicting `Last` when at capacity and incrementing `_evictions`) and return `new CacheLookupResult(true, value, "store")`.
     - If absent: increment `_falsePositives` and return `new CacheLookupResult(false, null, "false-positive-miss")`.

4. **Writes (`void Put(string key, string value)`)** & **Telemetry (`BloomLruStats Stats()`)**:
   - Validate non-null `key` and `value`, update the store, register `key` in the Bloom filter, and upsert `key` at MRU without counting updates to an existing LRU entry as evictions.
