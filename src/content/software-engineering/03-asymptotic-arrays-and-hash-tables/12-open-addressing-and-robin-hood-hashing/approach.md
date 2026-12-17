1. Define explicit slot states (`EMPTY` as absent key in lazy map, `TOMBSTONE`, and `OCCUPIED` holding `{ key, value, psl }`) and compute `home = ((hashFn(key) >>> 0) % capacity)`.
2. Write a shared probe lookup helper finding an existing key or stopping cleanly at `EMPTY`, after `capacity` probes, or at `slot.psl < dist` under `'robin-hood'` while no tombstone reuse has broken the displacement invariant.
3. Implement `insert` (updating in place if found, failing if full, and executing linear or Robin Hood placement/swaps), `get`, `delete` (tombstone marking), and `stats`.
