Seed the Bloom bitset in `__init__` for every key already present in `backing_store`, and reject `bool` values when validating integer config fields (`isinstance(x, bool)` is a subtype of `int` in Python).

---

Check the `OrderedDict` LRU cache before running Bloom hashes in `get(key)`, promoting hits via `move_to_end(key, last=True)`.

---

Pop the least recently used entry with `popitem(last=False)` only when inserting a brand-new key while `len(lru) >= capacity`.

---

Always register `key` inside the Bloom filter during `put(key, value)` so keys written after initialization can still be reloaded after LRU eviction.
