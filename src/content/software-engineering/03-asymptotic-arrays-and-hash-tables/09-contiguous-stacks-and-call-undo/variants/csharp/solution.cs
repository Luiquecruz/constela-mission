#nullable enable

public record DelimiterValidationResult(bool Valid, int? ErrorIndex, int MaxDepth);

public record HistoryCommand(string Type, string? Label = null);

public record UndoRedoSummary(IReadOnlyList<string> Applied, int RedoCount, int EvictedCount);

public static class StackTools
{
    private const int MaxAllowedDepth = 100_000;

    private static bool Matches(char opener, char closer) =>
        (opener == '(' && closer == ')')
        || (opener == '[' && closer == ']')
        || (opener == '{' && closer == '}');

    public static DelimiterValidationResult ValidateDelimiters(string source)
    {
        ArgumentNullException.ThrowIfNull(source);

        var stack = new Stack<char>();
        int maxDepth = 0;

        for (int i = 0; i < source.Length; i++)
        {
            char ch = source[i];
            if (ch is '(' or '[' or '{')
            {
                stack.Push(ch);
                if (stack.Count > maxDepth)
                {
                    maxDepth = stack.Count;
                }
            }
            else if (ch is ')' or ']' or '}')
            {
                if (stack.Count == 0 || !Matches(stack.Pop(), ch))
                {
                    return new DelimiterValidationResult(false, i, maxDepth);
                }
            }
        }

        return stack.Count > 0
            ? new DelimiterValidationResult(false, source.Length, maxDepth)
            : new DelimiterValidationResult(true, null, maxDepth);
    }

    public static UndoRedoSummary RunUndoRedoHistory(IReadOnlyList<HistoryCommand> commands, int maxDepth)
    {
        ArgumentNullException.ThrowIfNull(commands);
        if (maxDepth < 1 || maxDepth > MaxAllowedDepth)
        {
            throw new ArgumentOutOfRangeException(nameof(maxDepth), "Max depth must be between 1 and 100,000.");
        }

        var undo = new LinkedList<string>();
        var redo = new Stack<string>();
        int evictedCount = 0;

        foreach (var cmd in commands)
        {
            ArgumentNullException.ThrowIfNull(cmd);
            switch (cmd.Type)
            {
                case "apply":
                    if (cmd.Label is null)
                    {
                        throw new ArgumentException("Apply command requires a non-null Label.", nameof(commands));
                    }
                    undo.AddLast(cmd.Label);
                    if (undo.Count > maxDepth)
                    {
                        undo.RemoveFirst();
                        evictedCount++;
                    }
                    redo.Clear();
                    break;
                case "undo":
                    if (undo.Last is not null)
                    {
                        string label = undo.Last.Value;
                        undo.RemoveLast();
                        redo.Push(label);
                    }
                    break;
                case "redo":
                    if (redo.Count > 0)
                    {
                        undo.AddLast(redo.Pop());
                    }
                    break;
                default:
                    throw new ArgumentException($"Unknown command type: {cmd.Type}", nameof(commands));
            }
        }

        return new UndoRedoSummary(undo.ToArray(), redo.Count, evictedCount);
    }
}
