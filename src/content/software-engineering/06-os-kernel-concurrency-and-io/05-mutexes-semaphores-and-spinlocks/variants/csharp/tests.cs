using System;
using Dojo;

public static class SyncPrimitivesTests
{
    [Test("enforces mutual exclusion and fifo waiter handoff on mutex unlock")]
    public static void EnforcesMutualExclusionAndFifoHandoff()
    {
        var m = new Mutex();
        Assert.Equal("acquired", m.Lock("t1"));
        Assert.Equal(false, m.TryLock("t2"));
        Assert.Equal("queued", m.Lock("t2"));
        Assert.Equal("queued", m.Lock("t3"));
        Assert.Equal("t1", m.State().Owner);
        Assert.SequenceEqual(new[] { "t2", "t3" }, m.State().Waiters);

        Assert.Equal("t2", m.Unlock("t1"));
        Assert.Equal("t2", m.State().Owner);
        Assert.SequenceEqual(new[] { "t3" }, m.State().Waiters);
        Assert.Equal("t3", m.Unlock("t2"));
        Assert.Null(m.Unlock("t3"));
        Assert.Null(m.State().Owner);
        Assert.SequenceEqual(Array.Empty<string>(), m.State().Waiters);
    }

    // beginner mistake: allowing a non owner thread to unlock a mutex or failing to hand off to the first fifo waiter
    [Test("rejects unlock calls from threads that do not own the mutex")]
    public static void RejectsNonOwnerUnlock()
    {
        var m = new Mutex();
        m.Lock("owner");
        m.Lock("waiter");

        Assert.Throws<InvalidOperationException>(() => m.Unlock("intruder"));
        Assert.Throws<InvalidOperationException>(() => m.Unlock("waiter"));
        Assert.Equal("owner", m.State().Owner);
        Assert.SequenceEqual(new[] { "waiter" }, m.State().Waiters);
    }

    [Test("bounds concurrent permits with counting semaphores and wakes queued waiters")]
    public static void BoundsSemaphoresAndWakesWaiters()
    {
        var sem = new CountingSemaphore(2, 2);
        Assert.Equal("acquired", sem.Acquire("w1"));
        Assert.Equal("acquired", sem.Acquire("w2"));
        Assert.Equal("queued", sem.Acquire("w3"));
        Assert.Equal(0, sem.State().Permits);
        Assert.SequenceEqual(new[] { "w3" }, sem.State().Waiters);

        Assert.Equal("w3", sem.Release());
        Assert.Equal(0, sem.State().Permits);
        Assert.SequenceEqual(Array.Empty<string>(), sem.State().Waiters);
        Assert.Null(sem.Release());
        Assert.Null(sem.Release());
        Assert.Equal(2, sem.State().Permits);
        Assert.Throws<InvalidOperationException>(() => sem.Release());
    }

    [Test("recommends spinlocks only when lock hold time is shorter than context switch round trip")]
    public static void RecommendsSpinOnlyForShortHold()
    {
        var shortHold = SyncBench.CompareSpinVsSleep(new SpinVsSleepConfig(190.0, 1500.0, 25.0));
        Assert.Equal(200.0, shortHold.SpinCpuBurnNs, 1e-9);
        Assert.Equal(200.0, shortHold.SpinWakeupLatencyNs, 1e-9);
        Assert.Equal(3000.0, shortHold.SleepCpuBurnNs, 1e-9);
        Assert.Equal(3190.0, shortHold.SleepWakeupLatencyNs, 1e-9);
        Assert.Equal("spinlock", shortHold.Recommended);

        var longHold = SyncBench.CompareSpinVsSleep(new SpinVsSleepConfig(5000.0, 1500.0, 25.0));
        Assert.Equal("mutex", longHold.Recommended);

        Assert.Throws<ArgumentOutOfRangeException>(() => SyncBench.CompareSpinVsSleep(new SpinVsSleepConfig(0.0, 100.0, 10.0)));
        Assert.Throws<ArgumentOutOfRangeException>(() => new CountingSemaphore(2, 3));
    }
}
