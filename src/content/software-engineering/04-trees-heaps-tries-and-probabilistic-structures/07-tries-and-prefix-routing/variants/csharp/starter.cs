#nullable enable

public record TrieLookupResult(bool Found, string? Value);

public sealed class PrefixTrie
{
    public int Size => 0;
    public int NodeCount => 1;

    public void Insert(string word, string value)
    {
        // TODO: validate inputs, build nodes, set terminal marker and value
    }

    public TrieLookupResult Search(string word)
    {
        // TODO: check path AND terminal marker
        return new TrieLookupResult(false, null);
    }

    public bool StartsWith(string prefix)
    {
        // TODO: check non-empty trie and prefix existence
        return false;
    }

    public IReadOnlyList<string> Autocomplete(string prefix, int limit = 10)
    {
        // TODO: collect up to limit keys in ordinal sorted order
        return Array.Empty<string>();
    }

    public bool Delete(string word)
    {
        // TODO: clear terminal state and prune empty branch nodes
        return false;
    }
}
