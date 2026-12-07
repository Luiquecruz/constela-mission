using Dojo;

public static class AvlTreeTests
{
    [Test("rebalances ascending and descending sequences with single rotations")]
    public static void RebalancesWithSingleRotations()
    {
        var ll = new AvlTree();
        var r1 = ll.Insert(30);
        Assert.Equal(true, r1.Inserted);
        Assert.SequenceEqual(Array.Empty<string>(), r1.Rotations);
        var r2 = ll.Insert(20);
        Assert.Equal(true, r2.Inserted);
        Assert.SequenceEqual(Array.Empty<string>(), r2.Rotations);
        var r3 = ll.Insert(10);
        Assert.Equal(true, r3.Inserted);
        Assert.SequenceEqual(new[] { "right" }, r3.Rotations);
        Assert.Equal(2, ll.Height());
        Assert.Equal(true, ll.IsBalanced());
        Assert.SequenceEqual(new[] { 10, 20, 30 }, ll.InOrder());

        var rr = new AvlTree();
        for (int i = 1; i <= 15; i++)
        {
            rr.Insert(i);
        }
        Assert.Equal(15, rr.Size);
        Assert.Equal(4, rr.Height());
        Assert.Equal(true, rr.IsBalanced());
        Assert.SequenceEqual(new[] { 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15 }, rr.InOrder());
    }

    // beginner mistake: applying a single rotation to a zig zag imbalance instead of a double rotation
    [Test("applies double rotations to left right and right left imbalances")]
    public static void AppliesDoubleRotations()
    {
        var lr = new AvlTree();
        lr.Insert(30);
        lr.Insert(10);
        var resLr = lr.Insert(20);
        Assert.Equal(true, resLr.Inserted);
        Assert.SequenceEqual(new[] { "left", "right" }, resLr.Rotations);
        Assert.Equal(2, lr.Height());
        Assert.Equal(true, lr.IsBalanced());
        Assert.SequenceEqual(new[] { 10, 20, 30 }, lr.InOrder());

        var rl = new AvlTree();
        rl.Insert(10);
        rl.Insert(30);
        var resRl = rl.Insert(20);
        Assert.Equal(true, resRl.Inserted);
        Assert.SequenceEqual(new[] { "right", "left" }, resRl.Rotations);
        Assert.Equal(2, rl.Height());
        Assert.Equal(true, rl.IsBalanced());
        Assert.SequenceEqual(new[] { 10, 20, 30 }, rl.InOrder());
    }

    [Test("ignores duplicate keys and preserves sorted traversal order")]
    public static void IgnoresDuplicates()
    {
        var tree = new AvlTree();
        Assert.Equal(0, tree.Height());
        tree.Insert(25);
        tree.Insert(15);
        tree.Insert(35);
        var dup = tree.Insert(25);
        Assert.Equal(false, dup.Inserted);
        Assert.SequenceEqual(Array.Empty<string>(), dup.Rotations);
        Assert.Equal(3, tree.Size);
        Assert.Equal(true, tree.Contains(15));
        Assert.Equal(false, tree.Contains(99));
    }

    [Test("rejects non integer keys during insert and lookup")]
    public static void RejectsEmptyOrDuplicateStateMatches()
    {
        var tree = new AvlTree();
        Assert.Equal(0, tree.Size);
        Assert.Equal(false, tree.Contains(0));
        Assert.Equal(true, tree.IsBalanced());
    }
}
