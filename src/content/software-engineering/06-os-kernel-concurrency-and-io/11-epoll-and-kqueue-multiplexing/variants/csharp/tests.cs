using System;
using Dojo;

public static class EpollSimulatorTests
{
    [Test("keeps level triggered descriptors ready across waits until fully drained")]
    public static void KeepsLevelTriggeredReadyUntilDrained()
    {
        var ep = new EpollSimulator();
        ep.Register(10, "level");
        ep.Register(4, "level");
        ep.PushData(10, 500);
        ep.PushData(4, 200);

        Assert.SequenceEqual(
            new[]
            {
                new ReadyEvent(4, 200, "level"),
                new ReadyEvent(10, 500, "level")
            },
            ep.Wait(10)
        );

        Assert.Equal(new ReadResult(120, 80), ep.Read(4, 120));
        Assert.Equal(new ReadResult(500, 0), ep.Read(10, 500));

        Assert.SequenceEqual(new[] { new ReadyEvent(4, 80, "level") }, ep.Wait(10));
        Assert.Equal(new ReadResult(80, 0), ep.Read(4, 100));
        Assert.Equal(0, ep.Wait(10).Length);
    }

    // beginner mistake: expecting edge triggered mode to fire again on partial reads without new incoming data
    [Test("disarms edge triggered descriptors on wait even after partial reads until new data arrives")]
    public static void DisarmsEdgeTriggeredOnWaitUntilNewData()
    {
        var ep = new EpollSimulator();
        ep.Register(7, "edge");
        ep.PushData(7, 300);

        Assert.SequenceEqual(new[] { new ReadyEvent(7, 300, "edge") }, ep.Wait(4));
        Assert.Equal(new ReadResult(100, 200), ep.Read(7, 100));

        Assert.Equal(0, ep.Wait(4).Length);
        Assert.Equal(0, ep.Stats().ReadyCount);

        ep.PushData(7, 50);
        Assert.SequenceEqual(new[] { new ReadyEvent(7, 250, "edge") }, ep.Wait(4));
        Assert.Equal(new ReadResult(250, 0), ep.Read(7, 500));
    }

    [Test("caps events by max events per wait while keeping overflow edges armed and tracking scan savings")]
    public static void CapsEventsByMaxEventsAndTracksSavings()
    {
        var ep = new EpollSimulator();
        for (int fd = 100; fd < 150; fd++)
        {
            ep.Register(fd, "edge");
        }
        ep.PushData(101, 64);
        ep.PushData(110, 128);
        ep.PushData(120, 256);

        var batch1 = ep.Wait(2);
        Assert.SequenceEqual(
            new[]
            {
                new ReadyEvent(101, 64, "edge"),
                new ReadyEvent(110, 128, "edge")
            },
            batch1
        );
        Assert.Equal(1, ep.Stats().ReadyCount);

        var batch2 = ep.Wait(2);
        Assert.SequenceEqual(new[] { new ReadyEvent(120, 256, "edge") }, batch2);

        var st = ep.Stats();
        Assert.Equal(50, st.RegisteredCount);
        Assert.Equal(3, st.TotalReadyScans);
        Assert.Equal(100, st.TotalPollEquivalentScans);
    }

    [Test("validates descriptor registration, bounds, and unregister cleanup")]
    public static void ValidatesRegistrationAndBounds()
    {
        var ep = new EpollSimulator();
        Assert.Throws<ArgumentOutOfRangeException>(() => ep.Register(-1, "level"));
        ep.Register(3, "level");
        Assert.Throws<InvalidOperationException>(() => ep.Register(3, "edge"));
        Assert.Throws<ArgumentOutOfRangeException>(() => ep.PushData(3, 0));
        Assert.Throws<ArgumentOutOfRangeException>(() => ep.Read(3, 0));
        Assert.Throws<ArgumentOutOfRangeException>(() => ep.Wait(0));

        ep.Unregister(3);
        Assert.Throws<InvalidOperationException>(() => ep.Unregister(3));
        Assert.Throws<InvalidOperationException>(() => ep.PushData(3, 10));
    }
}
