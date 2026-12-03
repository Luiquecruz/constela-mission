using Dojo;

public static class StructLayouterTests
{
    [Test("aligns fields to natural boundaries and computes internal padding")]
    public static void AlignsFieldsNaturally()
    {
        var report = StructLayouter.Layout(new[]
        {
            new FieldSpec("flag", 1, 1),
            new FieldSpec("count", 8, 8),
            new FieldSpec("tag", 4, 4),
        });
        Assert.SequenceEqual(
            new[]
            {
                new PlacedField("flag", 0, 1, 0),
                new PlacedField("count", 8, 8, 0),
                new PlacedField("tag", 16, 4, 0),
            },
            report.Fields);
        Assert.Equal(8, report.StructAlign);
        Assert.Equal(24, report.TotalSize);
        Assert.Equal(11, report.PaddingBytes);
    }

    [Test("adds tail padding so total size is a multiple of struct alignment")]
    public static void AddsTailPadding()
    {
        var report = StructLayouter.Layout(new[]
        {
            new FieldSpec("id", 8, 8),
            new FieldSpec("active", 1, 1),
        });
        Assert.Equal(16, report.TotalSize);
        Assert.Equal(8, report.StructAlign);
        Assert.Equal(7, report.PaddingBytes);
    }

    // beginner mistake: packing concurrently written counters without cache-line isolation leaves them on cache line 0
    [Test("places isolated hot counters on distinct cache lines")]
    public static void IsolatesHotCounters()
    {
        var report = StructLayouter.Layout(
            new[]
            {
                new FieldSpec("workerA", 8, 8, IsolateLine: true),
                new FieldSpec("workerB", 8, 8, IsolateLine: true),
            },
            64);
        Assert.SequenceEqual(
            new[]
            {
                new PlacedField("workerA", 0, 8, 0),
                new PlacedField("workerB", 64, 8, 1),
            },
            report.Fields);
        Assert.Equal(64, report.StructAlign);
        Assert.Equal(128, report.TotalSize);
        Assert.Equal(112, report.PaddingBytes);
    }

    [Test("reduces wasted padding when fields are ordered largest first")]
    public static void ReducesPaddingWhenSorted()
    {
        var unsorted = StructLayouter.Layout(new[]
        {
            new FieldSpec("a", 1, 1),
            new FieldSpec("b", 8, 8),
            new FieldSpec("c", 1, 1),
        });
        var sorted = StructLayouter.Layout(new[]
        {
            new FieldSpec("b", 8, 8),
            new FieldSpec("a", 1, 1),
            new FieldSpec("c", 1, 1),
        });
        Assert.Equal(24, unsorted.TotalSize);
        Assert.Equal(16, sorted.TotalSize);
        Assert.True(sorted.PaddingBytes < unsorted.PaddingBytes);
    }

    [Test("rejects invalid alignments, duplicate names, and empty structs")]
    public static void RejectsInvalidInputs()
    {
        Assert.Throws<ArgumentException>(() => StructLayouter.Layout(Array.Empty<FieldSpec>()));
        Assert.Throws<ArgumentOutOfRangeException>(() => StructLayouter.Layout(new[] { new FieldSpec("x", 4, 3) }));
        Assert.Throws<ArgumentException>(() => StructLayouter.Layout(new[]
        {
            new FieldSpec("x", 4, 4),
            new FieldSpec("x", 4, 4),
        }));
        Assert.Throws<ArgumentOutOfRangeException>(() => StructLayouter.Layout(new[] { new FieldSpec("x", 4, 4) }, 48));
    }
}
