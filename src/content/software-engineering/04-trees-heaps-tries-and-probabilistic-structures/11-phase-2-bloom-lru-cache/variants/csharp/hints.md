1. Use `ulong` arithmetic (`((ulong)h1 + (ulong)i * (ulong)h2) % (ulong)_bitCount`) for Bloom probe positions so 32-bit unsigned additions never wrap or turn negative.
2. Combine `Dictionary<string, LinkedListNode<(string Key, string Value)>>` with `LinkedList<(string Key, string Value)>` (`AddFirst` for MRU, `Last` / `RemoveLast` for LRU eviction) for $O(1)$ operations.
3. Index every initial key from `backingStore` into the Bloom filter inside the constructor, and index every `Put` key into the Bloom filter as well.
4. Keep `Evictions` untouched when `Get` hits an existing LRU entry or when `Put` overwrites a key that already resides in the LRU cache.
