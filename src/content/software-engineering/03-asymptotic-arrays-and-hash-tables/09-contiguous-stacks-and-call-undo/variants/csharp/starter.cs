#nullable enable

public record DelimiterValidationResult(bool Valid, int? ErrorIndex, int MaxDepth);

public record HistoryCommand(string Type, string? Label = null);

public record UndoRedoSummary(IReadOnlyList<string> Applied, int RedoCount, int EvictedCount);

public static class StackTools
{
    public static DelimiterValidationResult ValidateDelimiters(string source)
    {
        // TODO: validate nested (), [], {} delimiters and return MaxDepth / ErrorIndex
        return new DelimiterValidationResult(false, 0, 0);
    }

    public static UndoRedoSummary RunUndoRedoHistory(IReadOnlyList<HistoryCommand> commands, int maxDepth)
    {
        // TODO: execute bounded undo/redo stack history and clear redo on apply
        return new UndoRedoSummary(Array.Empty<string>(), 0, 0);
    }
}
