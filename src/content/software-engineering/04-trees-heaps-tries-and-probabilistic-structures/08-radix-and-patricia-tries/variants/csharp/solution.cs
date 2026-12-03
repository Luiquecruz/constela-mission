#nullable enable

public record RadixLookupResult(bool Found, string? Value);
public record PrefixMatchResult(string? MatchedKey, string? Value);
public record RadixStats(int Size, int NodeCount, int CompressedEdges);

public sealed class RadixTree
{
    private sealed class Node
    {
        public string Label { get; set; }
        public Dictionary<char, Node> Children { get; } = new();
        public bool IsTerminal { get; set; }
        public string? Value { get; set; }

        public Node(string label, bool isTerminal = false, string? value = null)
        {
            Label = label;
            IsTerminal = isTerminal;
            Value = value;
        }
    }

    private readonly Node _root = new("");
    private int _size;
    private int _nodeCount = 1;

    private static int CommonPrefixLen(string a, string b)
    {
        int limit = Math.Min(a.Length, b.Length);
        int i = 0;
        while (i < limit && a[i] == b[i])
        {
            i++;
        }
        return i;
    }

    private static bool MatchesAt(string haystack, int offset, string prefix)
    {
        if (offset + prefix.Length > haystack.Length)
        {
            return false;
        }
        return string.CompareOrdinal(haystack, offset, prefix, 0, prefix.Length) == 0;
    }

    public void Insert(string key, string value)
    {
        if (string.IsNullOrEmpty(key))
        {
            throw new ArgumentException("Key must be non-empty.", nameof(key));
        }
        ArgumentNullException.ThrowIfNull(value);

        var cur = _root;
        string remaining = key;

        while (remaining.Length > 0)
        {
            if (!cur.Children.TryGetValue(remaining[0], out var edge))
            {
                cur.Children[remaining[0]] = new Node(remaining, true, value);
                _nodeCount++;
                _size++;
                return;
            }

            int common = CommonPrefixLen(remaining, edge.Label);
            if (common == edge.Label.Length)
            {
                if (common == remaining.Length)
                {
                    if (!edge.IsTerminal)
                    {
                        edge.IsTerminal = true;
                        _size++;
                    }
                    edge.Value = value;
                    return;
                }
                cur = edge;
                remaining = remaining[common..];
            }
            else
            {
                var split = new Node(edge.Label[..common]);
                _nodeCount++;
                cur.Children[split.Label[0]] = split;

                edge.Label = edge.Label[common..];
                split.Children[edge.Label[0]] = edge;

                if (common == remaining.Length)
                {
                    split.IsTerminal = true;
                    split.Value = value;
                    _size++;
                }
                else
                {
                    var tail = new Node(remaining[common..], true, value);
                    _nodeCount++;
                    split.Children[tail.Label[0]] = tail;
                    _size++;
                }
                return;
            }
        }
    }

    public RadixLookupResult Get(string key)
    {
        if (string.IsNullOrEmpty(key))
        {
            throw new ArgumentException("Key must be non-empty.", nameof(key));
        }

        var cur = _root;
        int offset = 0;
        while (offset < key.Length)
        {
            if (!cur.Children.TryGetValue(key[offset], out var edge) || !MatchesAt(key, offset, edge.Label))
            {
                return new RadixLookupResult(false, null);
            }
            offset += edge.Label.Length;
            cur = edge;
        }

        return cur.IsTerminal ? new RadixLookupResult(true, cur.Value) : new RadixLookupResult(false, null);
    }

    public PrefixMatchResult LongestPrefixMatch(string path)
    {
        ArgumentNullException.ThrowIfNull(path);

        var cur = _root;
        int offset = 0;
        string built = "";
        string? matchedKey = null;
        string? value = null;

        while (offset < path.Length)
        {
            if (!cur.Children.TryGetValue(path[offset], out var edge) || !MatchesAt(path, offset, edge.Label))
            {
                break;
            }
            offset += edge.Label.Length;
            built += edge.Label;
            cur = edge;
            if (cur.IsTerminal)
            {
                matchedKey = built;
                value = cur.Value;
            }
        }

        return new PrefixMatchResult(matchedKey, value);
    }

    public bool Delete(string key)
    {
        if (string.IsNullOrEmpty(key))
        {
            throw new ArgumentException("Key must be non-empty.", nameof(key));
        }

        var trail = new List<(Node Parent, Node Node)>();
        var cur = _root;
        int offset = 0;
        while (offset < key.Length)
        {
            if (!cur.Children.TryGetValue(key[offset], out var edge) || !MatchesAt(key, offset, edge.Label))
            {
                return false;
            }
            trail.Add((cur, edge));
            offset += edge.Label.Length;
            cur = edge;
        }

        if (!cur.IsTerminal)
        {
            return false;
        }
        cur.IsTerminal = false;
        cur.Value = null;
        _size--;

        for (int i = trail.Count - 1; i >= 0; i--)
        {
            var (parent, node) = trail[i];
            if (!node.IsTerminal && node.Children.Count == 0)
            {
                parent.Children.Remove(node.Label[0]);
                _nodeCount--;
            }
            else if (!node.IsTerminal && node.Children.Count == 1)
            {
                Node? onlyChild = null;
                foreach (var child in node.Children.Values)
                {
                    onlyChild = child;
                    break;
                }
                onlyChild!.Label = node.Label + onlyChild.Label;
                parent.Children[onlyChild.Label[0]] = onlyChild;
                _nodeCount--;
            }
            else
            {
                break;
            }
        }

        return true;
    }

    public RadixStats Stats()
    {
        int compressed = 0;
        var stack = new Stack<Node>();
        stack.Push(_root);
        while (stack.Count > 0)
        {
            var cur = stack.Pop();
            foreach (var child in cur.Children.Values)
            {
                if (child.Label.Length > 1)
                {
                    compressed++;
                }
                stack.Push(child);
            }
        }
        return new RadixStats(_size, _nodeCount, compressed);
    }
}
