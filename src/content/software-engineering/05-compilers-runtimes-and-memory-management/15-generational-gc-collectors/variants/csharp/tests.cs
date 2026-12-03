using System;
using Dojo;

public static class GenerationalGcTests
{
    [Test("reclaims short lived young allocations and promotes survivors across generations")]
    public static void ReclaimsYoungAndPromotesSurvivors()
    {
        var gc = new GenerationalGc(new GenerationalGcConfig(1024, 2));
        gc.Allocate("longLived", 256);
        gc.Allocate("temp1", 128);
        gc.Allocate("temp2", 64);
        gc.AddRoot("longLived");

        var m1 = gc.MinorCollect();
        Assert.Equal(2, m1.ReclaimedCount);
        Assert.Equal(192, m1.ReclaimedBytes);
        Assert.Equal(0, m1.PromotedCount);
        Assert.SequenceEqual(Array.Empty<string>(), m1.PromotedIds);
        Assert.Equal(0, m1.RememberedRootsScanned);
        Assert.Equal(1, gc.Stats().Gen1Count);

        var m2 = gc.MinorCollect();
        Assert.Equal(0, m2.ReclaimedCount);
        Assert.Equal(1, m2.PromotedCount);
        Assert.SequenceEqual(new[] { "longLived" }, m2.PromotedIds);
        Assert.Equal(1, gc.Stats().Gen2Count);
        Assert.Equal(1, gc.Stats().TotalPromotions);
    }

    // beginner mistake: ignoring old to young remembered set entries during a minor collection
    [Test("preserves young objects referenced from tenured parents via the remembered set")]
    public static void PreservesRememberedYoungChildren()
    {
        var gc = new GenerationalGc(new GenerationalGcConfig(1024, 1));
        gc.Allocate("oldCache", 512);
        gc.AddRoot("oldCache");
        Assert.SequenceEqual(new[] { "oldCache" }, gc.MinorCollect().PromotedIds);

        gc.Allocate("freshChild", 64);
        gc.AddReference("oldCache", "freshChild");
        Assert.Equal(1, gc.Stats().RememberedSetSize);

        var minor = gc.MinorCollect();
        Assert.Equal(1, minor.RememberedRootsScanned);
        Assert.Equal(0, minor.ReclaimedCount);
        Assert.SequenceEqual(new[] { "freshChild" }, minor.PromotedIds);
        Assert.Equal(0, gc.Stats().RememberedSetSize);
    }

    [Test("leaves unreachable tenured garbage until a major collection runs")]
    public static void LeavesTenuredGarbageUntilMajorCollect()
    {
        var gc = new GenerationalGc(new GenerationalGcConfig(1024, 1));
        gc.Allocate("tenuredDead", 300);
        gc.Allocate("tenuredLive", 200);
        gc.AddRoot("tenuredDead");
        gc.AddRoot("tenuredLive");
        gc.MinorCollect();

        gc.RemoveRoot("tenuredDead");
        var minorAfter = gc.MinorCollect();
        Assert.Equal(0, minorAfter.ReclaimedCount);
        Assert.Equal(2, gc.Stats().Gen2Count);

        var major = gc.MajorCollect();
        Assert.Equal(1, major.ReclaimedCount);
        Assert.Equal(300, major.ReclaimedBytes);
        Assert.Equal(1, major.LiveCount);
        Assert.Equal(200, major.LiveBytes);
        Assert.Equal(1, gc.Stats().Gen2Count);
    }

    [Test("rejects invalid promotion age, capacity bounds, and unknown object references")]
    public static void RejectsInvalidConfigsAndRefs()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => new GenerationalGc(new GenerationalGcConfig(0, 2)));
        Assert.Throws<ArgumentOutOfRangeException>(() => new GenerationalGc(new GenerationalGcConfig(512, 0)));
        Assert.Throws<ArgumentOutOfRangeException>(() => new GenerationalGc(new GenerationalGcConfig(512, 11)));

        var gc = new GenerationalGc(new GenerationalGcConfig(128, 2));
        Assert.Throws<ArgumentOutOfRangeException>(() => gc.Allocate("oversized", 256));
        Assert.Throws<ArgumentException>(() => gc.AddReference("missing", "alsoMissing"));
    }
}
