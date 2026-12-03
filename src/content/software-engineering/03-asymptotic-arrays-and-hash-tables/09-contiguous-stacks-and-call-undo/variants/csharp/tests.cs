using Dojo;

public static class StackToolsTests
{
    [Test("validates nested delimiters and detects mismatches and unclosed frames")]
    public static void ValidatesDelimiters()
    {
        Assert.Equal(new DelimiterValidationResult(true, null, 3), StackTools.ValidateDelimiters("fn(arr[0], {ok: [1, 2]})"));
        Assert.Equal(new DelimiterValidationResult(false, 2, 2), StackTools.ValidateDelimiters("([)]"));
        Assert.Equal(new DelimiterValidationResult(false, 0, 0), StackTools.ValidateDelimiters(")[]"));
        Assert.Equal(new DelimiterValidationResult(false, 3, 2), StackTools.ValidateDelimiters("({}"));
    }

    // beginner mistake: keeping stale redo entries after a new apply executes following an undo
    [Test("clears redo branch when applying a new mutation after undo")]
    public static void ClearsRedoBranchOnNewApply()
    {
        var result = StackTools.RunUndoRedoHistory(
            new[]
            {
                new HistoryCommand("apply", "insert-header"),
                new HistoryCommand("apply", "add-button"),
                new HistoryCommand("undo"),
                new HistoryCommand("apply", "add-table"),
                new HistoryCommand("redo"),
            },
            5);

        Assert.SequenceEqual(new string[] { "insert-header", "add-table" }, result.Applied);
        Assert.Equal(0, result.RedoCount);
        Assert.Equal(0, result.EvictedCount);
    }

    [Test("supports undo redo navigation and evicts oldest frames past max depth")]
    public static void SupportsUndoRedoAndEviction()
    {
        var result = StackTools.RunUndoRedoHistory(
            new[]
            {
                new HistoryCommand("apply", "c1"),
                new HistoryCommand("apply", "c2"),
                new HistoryCommand("apply", "c3"),
                new HistoryCommand("apply", "c4"),
                new HistoryCommand("undo"),
                new HistoryCommand("undo"),
                new HistoryCommand("redo"),
            },
            3);

        Assert.SequenceEqual(new string[] { "c2", "c3" }, result.Applied);
        Assert.Equal(1, result.RedoCount);
        Assert.Equal(1, result.EvictedCount);
    }

    [Test("rejects invalid command payloads, sparse arrays, and invalid max depths")]
    public static void RejectsInvalidInputs()
    {
        Assert.Throws<ArgumentNullException>(() => StackTools.ValidateDelimiters(null!));
        Assert.Throws<ArgumentOutOfRangeException>(() => StackTools.RunUndoRedoHistory(Array.Empty<HistoryCommand>(), 0));
        Assert.Throws<ArgumentException>(() => StackTools.RunUndoRedoHistory(new[] { new HistoryCommand("bogus") }, 2));
    }
}
