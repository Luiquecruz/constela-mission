#nullable enable

public record RadixLookupResult(bool Found, string? Value);
public record PrefixMatchResult(string? MatchedKey, string? Value);
public record RadixStats(int Size, int NodeCount, int CompressedEdges);

public sealed class RadixTree
{
    public void Insert(string key, string value)
    {
        // TODO: validate inputs and insert with compressed-edge splitting
    }

    public RadixLookupResult Get(string key)
    {
        // TODO: walk compressed edges and verify terminal match
        return new RadixLookupResult(false, null);
    }

    public PrefixMatchResult LongestPrefixMatch(string path)
    {
        // TODO: walk matching compressed edges and return deepest terminal match
        return new PrefixMatchResult(null, null);
    }

    public bool Delete(string key)
    {
        // TODO: unmark terminal, prune leaves, and compact single-child nodes
        return false;
    }

    public RadixStats Stats()
    {
        // TODO: return Size, NodeCount, CompressedEdges
        return new RadixStats(0, 1, 0);
    }
}
