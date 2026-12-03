using System;
using Dojo;

public static class DeadlockTests
{
    [Test("detects classic two thread circular wait deadlocks and clears them on release")]
    public static void DetectsTwoThreadDeadlocksAndClears()
    {
        var mgr = new LockManager(false);
        var r1 = mgr.Acquire("t1", "L1");
        Assert.Equal("acquired", r1.Status);
        Assert.Equal(false, r1.Deadlocked);
        Assert.Null(r1.Cycle);

        var r2 = mgr.Acquire("t2", "L2");
        Assert.Equal("acquired", r2.Status);
        Assert.Equal(false, r2.Deadlocked);
        Assert.Null(r2.Cycle);

        var r3 = mgr.Acquire("t1", "L2");
        Assert.Equal("blocked", r3.Status);
        Assert.Equal(false, r3.Deadlocked);
        Assert.Null(r3.Cycle);

        var r4 = mgr.Acquire("t2", "L1");
        Assert.Equal("blocked", r4.Status);
        Assert.Equal(true, r4.Deadlocked);
        Assert.SequenceEqual(new[] { "t1", "t2" }, r4.Cycle!);

        var cycles = mgr.DetectDeadlocks();
        Assert.Equal(1, cycles.Length);
        Assert.SequenceEqual(new[] { "t1", "t2" }, cycles[0]);

        Assert.Equal("t1", mgr.Release("t2", "L2"));
        Assert.Equal(0, mgr.DetectDeadlocks().Length);
    }

    // beginner mistake: checking only two thread direct swaps instead of arbitrary multi hop cycles in the wait for graph
    [Test("detects three thread and multi hop circular wait cycles across locks")]
    public static void DetectsThreeThreadCycles()
    {
        var mgr = new LockManager(false);
        mgr.Acquire("t1", "L1");
        mgr.Acquire("t2", "L2");
        mgr.Acquire("t3", "L3");

        var r1 = mgr.Acquire("t1", "L2");
        Assert.Equal("blocked", r1.Status);
        Assert.Equal(false, r1.Deadlocked);
        Assert.Null(r1.Cycle);

        var r2 = mgr.Acquire("t2", "L3");
        Assert.Equal("blocked", r2.Status);
        Assert.Equal(false, r2.Deadlocked);
        Assert.Null(r2.Cycle);

        var r3 = mgr.Acquire("t3", "L1");
        Assert.Equal("blocked", r3.Status);
        Assert.Equal(true, r3.Deadlocked);
        Assert.SequenceEqual(new[] { "t1", "t2", "t3" }, r3.Cycle!);

        var cycles = mgr.DetectDeadlocks();
        Assert.Equal(1, cycles.Length);
        Assert.SequenceEqual(new[] { "t1", "t2", "t3" }, cycles[0]);
    }

    [Test("prevents circular wait deadlocks when canonical lock ordering is enforced")]
    public static void EnforcesCanonicalLockOrder()
    {
        var mgr = new LockManager(true);
        Assert.Equal("acquired", mgr.Acquire("t1", "A").Status);
        Assert.Equal("acquired", mgr.Acquire("t1", "B").Status);
        mgr.Release("t1", "B");
        mgr.Release("t1", "A");

        Assert.Equal("acquired", mgr.Acquire("t2", "B").Status);
        Assert.Throws<InvalidOperationException>(() => mgr.Acquire("t2", "A"));
        Assert.Equal(0, mgr.DetectDeadlocks().Length);
    }

    [Test("rejects invalid lock identifiers, duplicate waiting, and non owner releases")]
    public static void RejectsInvalidIdsDuplicateWaitingAndNonOwnerReleases()
    {
        var mgr = new LockManager(false);
        Assert.Throws<ArgumentException>(() => mgr.Acquire("  ", "L1"));
        mgr.Acquire("t1", "L1");
        Assert.Throws<InvalidOperationException>(() => mgr.Acquire("t1", "L1"));
        Assert.Throws<InvalidOperationException>(() => mgr.Release("t2", "L1"));

        mgr.Acquire("t2", "L2");
        mgr.Acquire("t2", "L1");
        Assert.Throws<InvalidOperationException>(() => mgr.Acquire("t2", "L3"));
    }
}
