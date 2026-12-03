#nullable enable

public record AvlInsertResult(bool Inserted, IReadOnlyList<string> Rotations);

public sealed class AvlTree
{
    private sealed class Node
    {
        public int Key { get; }
        public int Height { get; set; } = 1;
        public Node? Left { get; set; }
        public Node? Right { get; set; }

        public Node(int key)
        {
            Key = key;
        }
    }

    private Node? _root;
    private int _size;

    public int Size => _size;

    private static int HeightOf(Node? node) => node?.Height ?? 0;

    private static void UpdateHeight(Node node) =>
        node.Height = 1 + Math.Max(HeightOf(node.Left), HeightOf(node.Right));

    private static int BalanceOf(Node node) => HeightOf(node.Left) - HeightOf(node.Right);

    private static Node RotateRight(Node y)
    {
        var x = y.Left!;
        y.Left = x.Right;
        x.Right = y;
        UpdateHeight(y);
        UpdateHeight(x);
        return x;
    }

    private static Node RotateLeft(Node x)
    {
        var y = x.Right!;
        x.Right = y.Left;
        y.Left = x;
        UpdateHeight(x);
        UpdateHeight(y);
        return y;
    }

    public AvlInsertResult Insert(int key)
    {
        var rotations = new List<string>();
        bool inserted = false;
        _root = InsertNode(_root, key, rotations, ref inserted);
        if (inserted)
        {
            _size++;
        }
        return new AvlInsertResult(inserted, rotations);
    }

    private static Node InsertNode(Node? node, int key, List<string> rotations, ref bool inserted)
    {
        if (node is null)
        {
            inserted = true;
            return new Node(key);
        }

        if (key < node.Key)
        {
            node.Left = InsertNode(node.Left, key, rotations, ref inserted);
        }
        else if (key > node.Key)
        {
            node.Right = InsertNode(node.Right, key, rotations, ref inserted);
        }
        else
        {
            return node;
        }

        UpdateHeight(node);
        int balance = BalanceOf(node);

        if (balance > 1 && key < node.Left!.Key)
        {
            rotations.Add("right");
            return RotateRight(node);
        }
        if (balance < -1 && key > node.Right!.Key)
        {
            rotations.Add("left");
            return RotateLeft(node);
        }
        if (balance > 1 && key > node.Left!.Key)
        {
            node.Left = RotateLeft(node.Left);
            rotations.Add("left");
            rotations.Add("right");
            return RotateRight(node);
        }
        if (balance < -1 && key < node.Right!.Key)
        {
            node.Right = RotateRight(node.Right);
            rotations.Add("right");
            rotations.Add("left");
            return RotateLeft(node);
        }

        return node;
    }

    public bool Contains(int key)
    {
        var cur = _root;
        while (cur is not null)
        {
            if (key < cur.Key)
            {
                cur = cur.Left;
            }
            else if (key > cur.Key)
            {
                cur = cur.Right;
            }
            else
            {
                return true;
            }
        }
        return false;
    }

    public IReadOnlyList<int> InOrder()
    {
        var result = new List<int>(_size);
        Visit(_root, result);
        return result;
    }

    private static void Visit(Node? node, List<int> result)
    {
        if (node is null)
        {
            return;
        }
        Visit(node.Left, result);
        result.Add(node.Key);
        Visit(node.Right, result);
    }

    public int Height() => HeightOf(_root);

    public bool IsBalanced() => CheckBalanced(_root);

    private static bool CheckBalanced(Node? node)
    {
        if (node is null)
        {
            return true;
        }
        if (Math.Abs(BalanceOf(node)) > 1)
        {
            return false;
        }
        return CheckBalanced(node.Left) && CheckBalanced(node.Right);
    }
}
