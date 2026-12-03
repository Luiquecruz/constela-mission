#nullable enable

public record FieldSpec(string Name, int Size, int Align, bool IsolateLine = false);
public record PlacedField(string Name, int Offset, int Size, int CacheLine);
public record StructLayoutReport(int TotalSize, int StructAlign, int PaddingBytes, IReadOnlyList<PlacedField> Fields);

public static class StructLayouter
{
    private static bool IsPowerOfTwo(int value) => value >= 1 && (value & (value - 1)) == 0;

    private static int AlignUp(int value, int alignment)
    {
        int remainder = value % alignment;
        return remainder == 0 ? value : checked(value + (alignment - remainder));
    }

    public static StructLayoutReport Layout(IReadOnlyList<FieldSpec> fields, int lineSizeBytes = 64)
    {
        ArgumentNullException.ThrowIfNull(fields);
        if (!IsPowerOfTwo(lineSizeBytes))
        {
            throw new ArgumentOutOfRangeException(nameof(lineSizeBytes), "Line size must be a positive power of two.");
        }
        if (fields.Count == 0)
        {
            throw new ArgumentException("Fields must be non-empty.", nameof(fields));
        }

        var seenNames = new HashSet<string>(StringComparer.Ordinal);
        var placed = new List<PlacedField>(fields.Count);
        int cursor = 0;
        int structAlign = 1;
        int payloadBytes = 0;

        foreach (FieldSpec field in fields)
        {
            ArgumentNullException.ThrowIfNull(field);
            if (string.IsNullOrWhiteSpace(field.Name))
            {
                throw new ArgumentException("Field name must be non-empty.", nameof(fields));
            }
            string name = field.Name.Trim();
            if (!seenNames.Add(name))
            {
                throw new ArgumentException($"Duplicate field name: {name}", nameof(fields));
            }
            if (field.Size < 1)
            {
                throw new ArgumentOutOfRangeException(nameof(fields), "Field size must be positive.");
            }
            if (!IsPowerOfTwo(field.Align))
            {
                throw new ArgumentOutOfRangeException(nameof(fields), "Field align must be a positive power of two.");
            }

            int effectiveAlign = field.IsolateLine ? Math.Max(field.Align, lineSizeBytes) : field.Align;
            int offset = AlignUp(cursor, effectiveAlign);
            int cacheLine = offset / lineSizeBytes;
            cursor = checked(offset + field.Size);
            structAlign = Math.Max(structAlign, effectiveAlign);
            payloadBytes = checked(payloadBytes + field.Size);

            placed.Add(new PlacedField(name, offset, field.Size, cacheLine));
        }

        int totalSize = AlignUp(cursor, structAlign);
        int paddingBytes = totalSize - payloadBytes;
        return new StructLayoutReport(totalSize, structAlign, paddingBytes, placed);
    }
}
