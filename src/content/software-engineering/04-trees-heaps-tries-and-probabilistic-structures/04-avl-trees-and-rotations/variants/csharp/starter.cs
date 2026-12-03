#nullable enable

public record AvlInsertResult(bool Inserted, IReadOnlyList<string> Rotations);

public sealed class AvlTree
{
    public int Size => 0;

    public AvlInsertResult Insert(int key)
    {
        // TODO: insert key and rebalance via LL/RR/LR/RL rotations
        return new AvlInsertResult(false, Array.Empty<string>());
    }

    public bool Contains(int key)
    {
        // TODO: search BST for key
        return false;
    }

    public IReadOnlyList<int> InOrder()
    {
        // TODO: return keys in ascending order
        return Array.Empty<int>();
    }

    public int Height()
    {
        // TODO: return tree height (0 if empty)
        return 0;
    }

    public bool IsBalanced()
    {
        // TODO: verify every node has |leftHeight - rightHeight| <= 1
        return true;
    }
}
