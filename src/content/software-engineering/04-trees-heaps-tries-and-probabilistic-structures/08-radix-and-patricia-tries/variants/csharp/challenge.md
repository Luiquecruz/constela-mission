Implement `RadixTree` and its result records in C#:

- `RadixLookupResult(bool Found, string? Value)`
- `PrefixMatchResult(string? MatchedKey, string? Value)`
- `RadixStats(int Size, int NodeCount, int CompressedEdges)`
- `void Insert(string key, string value)`: splits compressed edges cleanly on partial prefix matches, upserts existing keys in place.
- `RadixLookupResult Get(string key)`
- `PrefixMatchResult LongestPrefixMatch(string path)`
- `bool Delete(string key)`: clears terminal marker, prunes empty leaves, merges single-child non-terminal nodes.
- `RadixStats Stats()`
