Implement `FieldSpec`, `PlacedField`, `StructLayoutReport`, and `StructLayouter` in C#:

```csharp
public record FieldSpec(string Name, int Size, int Align, bool IsolateLine = false);
public record PlacedField(string Name, int Offset, int Size, int CacheLine);
public record StructLayoutReport(int TotalSize, int StructAlign, int PaddingBytes, IReadOnlyList<PlacedField> Fields);

public static class StructLayouter
{
    public static StructLayoutReport Layout(IReadOnlyList<FieldSpec> fields, int lineSizeBytes = 64)
}
```

- Validates non-null non-empty `fields`, positive power-of-two `lineSizeBytes`, unique non-whitespace trimmed `Name`, positive `Size`, and positive power-of-two `Align`.
- Aligns each field to `effectiveAlign = field.IsolateLine ? Math.Max(field.Align, lineSizeBytes) : field.Align`, computes `CacheLine = offset / lineSizeBytes`, rounds final cursor up to `StructAlign = max(effectiveAlign)`, and computes `PaddingBytes = TotalSize - sum(Size)`. Use `checked` arithmetic on offsets/sizes.
