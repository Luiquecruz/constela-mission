Implement `OpenAddressingTable` and its result records in C# supporting `"linear"` and `"robin-hood"` probing with tombstone deletions:

- `InsertResult(int Probes, int Swaps)`
- `LookupResult(bool Found, string? Value, int Probes)`
- `TableStats(int Size, int Capacity, int Tombstones, int MaxProbeDistance)`
- `new OpenAddressingTable(int capacity, string strategy = "linear", Func<string, uint>? hashFn = null)` (`1 <= capacity <= 100_000`)
- `InsertResult Insert(string key, string value)`
- `LookupResult Get(string key)`
- `bool Delete(string key)`
- `TableStats Stats()`
