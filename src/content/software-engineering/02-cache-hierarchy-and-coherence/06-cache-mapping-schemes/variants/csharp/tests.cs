using Dojo;

public static class CacheMapperTests
{
    [Test("splits addresses into tag, set index, and block offset")]
    public static void SplitsAddresses()
    {
        var config = new CacheGeometry(512, 64, 2);
        Assert.Equal(new DecodedAddress(0, 0, 0, 4), CacheMapper.DecodeAddress(0, config));
        Assert.Equal(new DecodedAddress(0, 1, 13, 4), CacheMapper.DecodeAddress(64 + 13, config));
        Assert.Equal(new DecodedAddress(1, 1, 5, 4), CacheMapper.DecodeAddress(256 + 64 + 5, config));
    }

    [Test("reduces set index to zero for a fully associative cache")]
    public static void ReducesFullyAssociativeSetIndex()
    {
        var config = new CacheGeometry(256, 64, 4);
        Assert.Equal(new DecodedAddress(0, 0, 0, 1), CacheMapper.DecodeAddress(0, config));
        Assert.Equal(new DecodedAddress(16, 0, 19, 1), CacheMapper.DecodeAddress(1024 + 19, config));
    }

    [Test("identifies set conflicts when distinct tags exceed associativity")]
    public static void IdentifiesSetConflicts()
    {
        var config = new CacheGeometry(512, 64, 2);
        var report = CacheMapper.DetectSetConflicts(new long[] { 0, 256, 512, 64, 320 }, config);
        Assert.Equal(2, config.Ways);
        Assert.Equal(3, report.MaxOccupancy);
        Assert.SequenceEqual(new[] { 0 }, report.ConflictingSets);
    }

    // beginner mistake: counting total accesses per set instead of distinct tags, falsely flagging repeated hits as conflicts
    [Test("ignores duplicate accesses to the same tag when counting conflicts")]
    public static void IgnoresDuplicateTagAccesses()
    {
        var config = new CacheGeometry(512, 64, 2);
        var report = CacheMapper.DetectSetConflicts(new long[] { 0, 4, 8, 256, 260, 0, 264 }, config);
        Assert.Equal(2, report.MaxOccupancy);
        Assert.SequenceEqual(Array.Empty<int>(), report.ConflictingSets);

        var empty = CacheMapper.DetectSetConflicts(Array.Empty<long>(), config);
        Assert.Equal(0, empty.MaxOccupancy);
        Assert.SequenceEqual(Array.Empty<int>(), empty.ConflictingSets);
    }

    [Test("rejects non-power-of-two geometry and negative addresses")]
    public static void RejectsInvalidGeometry()
    {
        var valid = new CacheGeometry(512, 64, 2);
        Assert.Throws<ArgumentOutOfRangeException>(() => CacheMapper.DecodeAddress(-1, valid));
        Assert.Throws<ArgumentOutOfRangeException>(() => CacheMapper.DecodeAddress(0, new CacheGeometry(384, 64, 2)));
        Assert.Throws<ArgumentOutOfRangeException>(() => CacheMapper.DecodeAddress(0, new CacheGeometry(128, 64, 4)));
    }
}
