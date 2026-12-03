Implement `TrieLookupResult` and `PrefixTrie` in C#:

- `public record TrieLookupResult(bool Found, string? Value);`
- `PrefixTrie`:
  - `int Size` and `int NodeCount` (`1` when empty).
  - `void Insert(string word, string value)`
  - `TrieLookupResult Search(string word)` (true only when terminal)
  - `bool StartsWith(string prefix)`
  - `IReadOnlyList<string> Autocomplete(string prefix, int limit = 10)` (ordinal lexicographical order)
  - `bool Delete(string word)` (clears terminal state and prunes orphan nodes)
