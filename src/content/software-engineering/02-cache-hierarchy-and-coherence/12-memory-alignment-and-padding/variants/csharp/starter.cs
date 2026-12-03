#nullable enable

public record FieldSpec(string Name, int Size, int Align, bool IsolateLine = false);
public record PlacedField(string Name, int Offset, int Size, int CacheLine);
public record StructLayoutReport(int TotalSize, int StructAlign, int PaddingBytes, IReadOnlyList<PlacedField> Fields);

public static class StructLayouter
{
    public static StructLayoutReport Layout(IReadOnlyList<FieldSpec> fields, int lineSizeBytes = 64)
    {
        // TODO: validate inputs and compute field offsets, cache lines, total size, and padding
        return new StructLayoutReport(0, 1, 0, Array.Empty<PlacedField>());
    }
}
