using System;
using Dojo;

public static class RefCountHeapTests
{
    [Test("reclaims objects immediately when their reference count reaches zero")]
    public static void ReclaimsImmediatelyOnZeroCount()
    {
        var heap = new RefCountHeap();
        heap.Allocate("req", 120);
        heap.Allocate("buf", 256);
        heap.AddEdge("req", "buf");

        Assert.Equal(0, heap.ReleaseRoot("buf"));
        Assert.Equal(2, heap.Stats().LiveCount);

        Assert.Equal(1, heap.RemoveEdge("req", "buf"));
        Assert.Equal(1, heap.Stats().LiveCount);
        Assert.Equal(120, heap.Stats().LiveBytes);
    }

    // beginner mistake: forgetting to decrement outgoing child counts when an object is reclaimed
    [Test("cascades reclamation through outgoing children when a parent dies")]
    public static void CascadesThroughChildren()
    {
        var heap = new RefCountHeap();
        heap.Allocate("root", 64);
        heap.Allocate("child", 128);
        heap.Allocate("grandchild", 256);

        heap.AddEdge("root", "child");
        heap.AddEdge("child", "grandchild");
        Assert.Equal(0, heap.ReleaseRoot("child"));
        Assert.Equal(0, heap.ReleaseRoot("grandchild"));

        Assert.Equal(3, heap.ReleaseRoot("root"));
        var st = heap.Stats();
        Assert.Equal(0, st.LiveCount);
        Assert.Equal(3, st.ReclaimedCount);
        Assert.Equal(0, st.LiveBytes);
        Assert.SequenceEqual(Array.Empty<string>(), st.LeakedCycleIds);
        Assert.Equal(0, st.LeakedBytes);
    }

    [Test("retains unreachable circular graphs and reports them as leaked cycles")]
    public static void RetainsAndReportsCycles()
    {
        var heap = new RefCountHeap();
        heap.Allocate("nodeB", 200);
        heap.Allocate("nodeA", 100);
        heap.Allocate("active", 50);

        heap.AddEdge("nodeA", "nodeB");
        heap.AddEdge("nodeB", "nodeA");

        Assert.Equal(0, heap.ReleaseRoot("nodeA"));
        Assert.Equal(0, heap.ReleaseRoot("nodeB"));

        Assert.SequenceEqual(new[] { "nodeA", "nodeB" }, heap.DetectLeakedCycles());
        var st = heap.Stats();
        Assert.Equal(3, st.LiveCount);
        Assert.Equal(0, st.ReclaimedCount);
        Assert.Equal(350, st.LiveBytes);
        Assert.SequenceEqual(new[] { "nodeA", "nodeB" }, st.LeakedCycleIds);
        Assert.Equal(300, st.LeakedBytes);
    }

    [Test("rejects duplicate object ids, unknown references, and double root release")]
    public static void RejectsInvalidOperations()
    {
        var heap = new RefCountHeap();
        heap.Allocate("a", 32);
        Assert.Throws<ArgumentException>(() => heap.Allocate("a", 32));
        Assert.Throws<ArgumentOutOfRangeException>(() => heap.Allocate("bad", 0));
        Assert.Throws<ArgumentException>(() => heap.AddEdge("a", "missing"));
        Assert.Throws<InvalidOperationException>(() => heap.RemoveEdge("a", "a"));

        heap.Allocate("b", 16);
        heap.AddEdge("a", "b");
        heap.ReleaseRoot("b");
        Assert.Throws<InvalidOperationException>(() => heap.ReleaseRoot("b"));
    }
}
