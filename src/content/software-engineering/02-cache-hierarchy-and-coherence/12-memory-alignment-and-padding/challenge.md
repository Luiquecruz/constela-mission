Implement `layoutStruct(fields, lineSizeBytes = 64)` in TypeScript to compute exact natural alignment, cache-line isolation, internal padding, and tail padding for a struct:

```ts
export interface FieldSpec {
  name: string;
  size: number;
  align: number;
  isolateLine?: boolean;
}
```

- Validates:
  - `lineSizeBytes` is a positive power-of-two safe integer.
  - `fields` is a non-empty, non-sparse array of objects with non-empty unique trimmed `name`, positive safe integer `size`, positive power-of-two safe integer `align`, and optional boolean `isolateLine` (`false` if omitted).
- Layout rules:
  - For each field in order:
    - `effectiveAlign = field.isolateLine ? Math.max(field.align, lineSizeBytes) : field.align`
    - `offset = Math.ceil(cursor / effectiveAlign) * effectiveAlign`
    - `cacheLine = Math.floor(offset / lineSizeBytes)`
    - Advance `cursor = offset + field.size`, and update `structAlign = Math.max(structAlign, effectiveAlign)`.
  - `totalSize = Math.ceil(cursor / structAlign) * structAlign`
  - `paddingBytes = totalSize - sumOfFieldSizes`
- Returns `{ totalSize, structAlign, paddingBytes, fields: [{ name, offset, size, cacheLine }, ...] }`.
