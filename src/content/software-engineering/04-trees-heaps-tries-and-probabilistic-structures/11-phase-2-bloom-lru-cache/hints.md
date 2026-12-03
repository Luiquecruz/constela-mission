Keep every initial `backingStore` key indexed in the Bloom filter inside the constructor so existing cold keys pass the guard and can still load on first read.

---

Check the LRU structure first in `get`, then check `bloomMightContain`, and only increment `storeReads` when you actually consult the backing store.

---

Updating a key that already exists in the LRU (via `get` hit or `put` overwrite) promotes it to MRU and never counts as an eviction.

---

Every `put` must register the key in the Bloom filter as well as the backing store and LRU; otherwise, once LRU capacity evicts that key, future reads will falsely return `bloom-reject`.
