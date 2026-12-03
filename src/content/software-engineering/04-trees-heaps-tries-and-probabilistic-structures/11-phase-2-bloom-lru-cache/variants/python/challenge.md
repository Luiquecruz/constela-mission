# Challenge: Bloom-Guarded LRU Cache

Implement `BloomLruCache` in Python using a bounded **LRU cache** (`collections.OrderedDict`), a bit-packed **Bloom filter** (`bytearray(ceil(bit_count / 8))`), and a cloned key-value **backing store**:

1. **Construction (`__init__(self, config: dict, backing_store: dict[str, str])`)**:
   - Validate `capacity` (`1..100,000`), `bit_count` (`8..1,000,000`), `hash_count` (`1..16`), and ensure `backing_store` is a `dict[str, str]` (reject booleans where integers are required).
   - Store a defensive copy of `backing_store` and add every initial key into the Bloom bitset using UTF-8 FNV-1a + Murmur3 `fmix32` double hashing (`h1`, `h2 | 1`).

2. **Reads (`get(key)`)**:
   - Validate `key` is `str`.
   - If `key` is in the LRU cache: promote to MRU (`move_to_end(key, last=True)`), increment `lru_hits`, and return `{"found": True, "value": value, "source": "lru"}`.
   - Else if any Bloom bit is `0`: increment `bloom_rejects` and return `{"found": False, "value": None, "source": "bloom-reject"}`.
   - Else query the backing store (`store_reads += 1`):
     - If found: insert into LRU (evicting the oldest item with `popitem(last=False)` and incrementing `evictions` when full) and return `{"found": True, "value": value, "source": "store"}`.
     - If absent: increment `false_positives` and return `{"found": False, "value": None, "source": "false-positive-miss"}`.

3. **Writes (`put(key, value)`)**:
   - Validate `key` and `value` are `str`.
   - Update `backing_store`, add `key` to the Bloom filter, and upsert `key` as MRU in the LRU cache without counting updates to an already-cached key as evictions.

4. **Telemetry (`stats()`)**:
   - Return `{"lru_size", "capacity", "lru_hits", "bloom_rejects", "store_reads", "false_positives", "evictions"}`.
