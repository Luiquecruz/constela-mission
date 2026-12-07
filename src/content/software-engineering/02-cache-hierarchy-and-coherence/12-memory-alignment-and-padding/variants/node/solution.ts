export interface FieldSpec {
  name: string;
  size: number;
  align: number;
  isolateLine?: boolean;
}

export interface PlacedField {
  name: string;
  offset: number;
  size: number;
  cacheLine: number;
}

export interface StructLayoutReport {
  totalSize: number;
  structAlign: number;
  paddingBytes: number;
  fields: PlacedField[];
}

function isPowerOfTwo(value: number): boolean {
  if (!Number.isSafeInteger(value) || value < 1) {
    return false;
  }
  let current = value;
  while (current > 1) {
    if (current % 2 !== 0) {
      return false;
    }
    current /= 2;
  }
  return true;
}

function alignUp(value: number, alignment: number): number {
  const remainder = value % alignment;
  const aligned = remainder === 0 ? value : value + (alignment - remainder);
  if (!Number.isSafeInteger(aligned)) {
    throw new Error('aligned offset exceeds MAX_SAFE_INTEGER');
  }
  return aligned;
}

export function layoutStruct(fields: FieldSpec[], lineSizeBytes = 64): StructLayoutReport {
  if (!isPowerOfTwo(lineSizeBytes)) {
    throw new Error('lineSizeBytes must be a positive power of two');
  }
  if (!Array.isArray(fields) || fields.length === 0) {
    throw new Error('fields must be a non-empty array');
  }

  const seenNames = new Set<string>();
  const placed: PlacedField[] = [];
  let cursor = 0;
  let structAlign = 1;
  let payloadBytes = 0;

  for (let i = 0; i < fields.length; i++) {
    if (!(i in fields)) {
      throw new Error('fields must not be sparse');
    }
    const field = fields[i];
    if (!field || typeof field !== 'object') {
      throw new Error('each field must be an object');
    }
    if (typeof field.name !== 'string' || field.name.trim().length === 0) {
      throw new Error('field name must be a non-empty string');
    }
    const normalizedName = field.name.trim();
    if (seenNames.has(normalizedName)) {
      throw new Error(`duplicate field name: ${normalizedName}`);
    }
    seenNames.add(normalizedName);

    if (!Number.isSafeInteger(field.size) || field.size < 1) {
      throw new Error('field size must be a positive safe integer');
    }
    if (!isPowerOfTwo(field.align)) {
      throw new Error('field align must be a positive power of two');
    }
    if (field.isolateLine !== undefined && typeof field.isolateLine !== 'boolean') {
      throw new Error('isolateLine must be a boolean when provided');
    }

    const isolate = field.isolateLine === true;
    const effectiveAlign = isolate ? Math.max(field.align, lineSizeBytes) : field.align;
    const offset = alignUp(cursor, effectiveAlign);
    const cacheLine = Math.floor(offset / lineSizeBytes);
    const nextCursor = offset + field.size;
    if (!Number.isSafeInteger(nextCursor)) {
      throw new Error('struct size exceeds MAX_SAFE_INTEGER');
    }

    placed.push({
      name: normalizedName,
      offset,
      size: field.size,
      cacheLine,
    });
    cursor = nextCursor;
    structAlign = Math.max(structAlign, effectiveAlign);
    payloadBytes += field.size;
  }

  const totalSize = alignUp(cursor, structAlign);
  const paddingBytes = totalSize - payloadBytes;

  return {
    totalSize,
    structAlign,
    paddingBytes,
    fields: placed,
  };
}
