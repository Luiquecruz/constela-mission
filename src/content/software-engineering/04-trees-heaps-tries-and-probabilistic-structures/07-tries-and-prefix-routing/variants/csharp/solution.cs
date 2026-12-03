#nullable enable

public record TrieLookupResult(bool Found, string? Value);

public sealed class PrefixTrie
{
    private sealed class Node
    {
        public Dictionary<char, Node> Children { get; } = new();
        public bool IsTerminal { get; set; }
        public string? Value { get; set; }
    }

    private readonly Node _root = new();
    private int _size;
    private int _nodeCount = 1;

    public int Size => _size;
    public int NodeCount => _nodeCount;

    private Node? WalkPath(string text)
    {
        var cur = _root;
        foreach (char ch in text)
        {
            if (!cur.Children.TryGetValue(ch, out var next))
            {
                return null;
            }
            cur = next;
        }
        return cur;
    }

    public void Insert(string word, string value)
    {
        if (string.IsNullOrEmpty(word))
        {
            throw new ArgumentException("Word must be non-empty.", nameof(word));
        }
        ArgumentNullException.ThrowIfNull(value);

        var cur = _root;
        foreach (char ch in word)
        {
            if (!cur.Children.TryGetValue(ch, out var next))
            {
                next = new Node();
                cur.Children[ch] = next;
                _nodeCount++;
            }
            cur = next;
        }

        if (!cur.IsTerminal)
        {
            cur.IsTerminal = true;
            _size++;
        }
        cur.Value = value;
    }

    public TrieLookupResult Search(string word)
    {
        if (string.IsNullOrEmpty(word))
        {
            throw new ArgumentException("Word must be non-empty.", nameof(word));
        }
        var node = WalkPath(word);
        return node is not null && node.IsTerminal
            ? new TrieLookupResult(true, node.Value)
            : new TrieLookupResult(false, null);
    }

    public bool StartsWith(string prefix)
    {
        ArgumentNullException.ThrowIfNull(prefix);
        return _size > 0 && WalkPath(prefix) is not null;
    }

    public IReadOnlyList<string> Autocomplete(string prefix, int limit = 10)
    {
        ArgumentNullException.ThrowIfNull(prefix);
        if (limit < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(limit), "Limit must be non-negative.");
        }
        if (limit == 0 || _size == 0)
        {
            return Array.Empty<string>();
        }

        var start = WalkPath(prefix);
        if (start is null)
        {
            return Array.Empty<string>();
        }

        var matches = new List<string>();
        var stack = new Stack<(Node Node, string Word)>();
        stack.Push((start, prefix));

        while (stack.Count > 0 && matches.Count < limit)
        {
            var (node, word) = stack.Pop();
            if (node.IsTerminal)
            {
                matches.Add(word);
                if (matches.Count == limit)
                {
                    break;
                }
            }

            if (node.Children.Count > 0)
            {
                var keys = new List<char>(node.Children.Keys);
                keys.Sort();
                for (int i = keys.Count - 1; i >= 0; i--)
                {
                    char ch = keys[i];
                    stack.Push((node.Children[ch], word + ch));
                }
            }
        }

        return matches;
    }

    public bool Delete(string word)
    {
        if (string.IsNullOrEmpty(word))
        {
            throw new ArgumentException("Word must be non-empty.", nameof(word));
        }

        var trail = new List<(Node Parent, char Ch, Node Child)>(word.Length);
        var cur = _root;
        foreach (char ch in word)
        {
            if (!cur.Children.TryGetValue(ch, out var next))
            {
                return false;
            }
            trail.Add((cur, ch, next));
            cur = next;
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
            var (parent, ch, node) = trail[i];
            if (!node.IsTerminal && node.Children.Count == 0)
            {
                parent.Children.Remove(ch);
                _nodeCount--;
            }
            else
            {
                break;
            }
        }
        return true;
    }
}
