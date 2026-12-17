using System;
using Dojo;

public static class FileDescriptorTableTests
{
    [Test("reserves standard descriptors and allocates lowest unused fd slots on open and close")]
    public static void AllocatesLowestUnusedFdSlots()
    {
        var table = new FileDescriptorTable(6, 16);
        var initial = table.Stats();
        Assert.Equal(6, initial.SoftLimit);
        Assert.Equal(16, initial.HardLimit);
        Assert.Equal(3, initial.OpenFdCount);
        Assert.Equal(3, initial.ActiveOfdCount);
        Assert.Equal(3, initial.LowestFreeFd!.Value);

        int fd3 = table.Open("/var/log/app.log", "file");
        int fd4 = table.Open("tcp://10.0.0.1:5432", "socket");
        int fd5 = table.Open("pipe:[101]", "pipe");
        Assert.Equal(3, fd3);
        Assert.Equal(4, fd4);
        Assert.Equal(5, fd5);
        Assert.Null(table.Stats().LowestFreeFd);
        Assert.Throws<InvalidOperationException>(() => table.Open("/tmp/overflow.txt"));

        var closed = table.Close(fd4);
        Assert.Equal(4, closed.ClosedFd);
        Assert.Equal(true, closed.UnderlyingReleased);
        Assert.Equal(4, table.Stats().LowestFreeFd!.Value);
        Assert.Equal(4, table.Open("/tmp/reclaimed.txt"));
    }

    // beginner mistake: releasing the underlying open file description immediately on close when duplicate descriptors still exist
    [Test("shares open file descriptions across dup and releases only when final descriptor closes")]
    public static void SharesOfdAcrossDup()
    {
        var table = new FileDescriptorTable(8, 16);
        int orig = table.Open("/var/data/segment.sst", "file");
        int copy = table.Dup(orig);
        Assert.Equal(3, orig);
        Assert.Equal(4, copy);

        var mid = table.Stats();
        Assert.Equal(5, mid.OpenFdCount);
        Assert.Equal(4, mid.ActiveOfdCount);
        Assert.Equal(5, mid.LowestFreeFd!.Value);

        var c1 = table.Close(orig);
        Assert.Equal(3, c1.ClosedFd);
        Assert.Equal(false, c1.UnderlyingReleased);
        Assert.Equal(4, table.Stats().ActiveOfdCount);

        var c2 = table.Close(copy);
        Assert.Equal(4, c2.ClosedFd);
        Assert.Equal(true, c2.UnderlyingReleased);
        Assert.Equal(3, table.Stats().ActiveOfdCount);
        Assert.Throws<InvalidOperationException>(() => table.Dup(orig));
    }

    [Test("enforces dynamic soft limit adjustments without exceeding hard limit")]
    public static void EnforcesSoftLimitAdjustments()
    {
        var table = new FileDescriptorTable(4, 6);
        int fd3 = table.Open("/tmp/a", "file");
        Assert.Equal(3, fd3);
        Assert.Throws<InvalidOperationException>(() => table.Dup(fd3));

        table.SetSoftLimit(6);
        int fd4 = table.Dup(fd3);
        int fd5 = table.Open("/tmp/b", "socket");
        Assert.Equal(4, fd4);
        Assert.Equal(5, fd5);
        Assert.Throws<ArgumentOutOfRangeException>(() => table.SetSoftLimit(7));

        table.SetSoftLimit(3);
        Assert.Null(table.Stats().LowestFreeFd);
        Assert.Throws<InvalidOperationException>(() => table.Open("/tmp/c"));

        var res = table.Close(fd5);
        Assert.Equal(5, res.ClosedFd);
        Assert.Equal(true, res.UnderlyingReleased);
    }

    [Test("rejects invalid constructor limits, closed descriptors, and invalid paths")]
    public static void RejectsInvalidLimitsAndDescriptors()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => new FileDescriptorTable(2, 10));
        Assert.Throws<ArgumentOutOfRangeException>(() => new FileDescriptorTable(12, 10));
        Assert.Throws<ArgumentOutOfRangeException>(() => new FileDescriptorTable(10, 70000));

        var table = new FileDescriptorTable(5, 10);
        Assert.Throws<ArgumentException>(() => table.Open("   "));
        Assert.Throws<InvalidOperationException>(() => table.Close(99));
        Assert.Throws<InvalidOperationException>(() => table.Dup(99));
        Assert.Throws<ArgumentOutOfRangeException>(() => table.SetSoftLimit(2));
    }
}
