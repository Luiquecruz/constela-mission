import { z } from 'zod';
import { LANGUAGES, PROVIDERS, tracks, type LanguageId, type ProjectFiles, type ProviderId, type Track, type TrackId } from '@/content';
import { migrateStateManagementProgress } from './legacyStateProgress';
import type { ProgressState } from './progressStore';

export const PROGRESS_FILE_FORMAT = 'constela-mission-progress' as const;
export const PROGRESS_SCHEMA_VERSION = 1 as const;
export const MAX_IMPORT_COMPRESSED_BYTES = 10 * 1024 * 1024;
export const MAX_IMPORT_RAW_BYTES = 25 * 1024 * 1024;

export type ProgressImportErrorCode = 'FILE_TOO_LARGE' | 'CORRUPT_ARCHIVE' | 'INVALID_JSON' | 'INVALID_SCHEMA' | 'UNSUPPORTED_VERSION' | 'CHECKSUM_MISMATCH';

export class ProgressImportError extends Error {
  readonly code: ProgressImportErrorCode;

  constructor(code: ProgressImportErrorCode, message: string) {
    super(message);
    this.name = 'ProgressImportError';
    this.code = code;
  }
}

export interface ProgressBackupEnvelope {
  format: typeof PROGRESS_FILE_FORMAT;
  schemaVersion: typeof PROGRESS_SCHEMA_VERSION;
  exportedAt: string;
  checksum?: string;
  data: ProgressState;
}

export type ImportMode = 'merge' | 'replace';

export interface ParsedProgressBackup {
  data: ProgressState;
  exportedAt: string;
  checksumVerified: boolean;
  ignoredKeys: string[];
  byteSize: number;
  compressed: boolean;
}

export interface TrackImportDelta {
  trackId: TrackId;
  title: string;
  challengesBefore: number;
  challengesAfter: number;
  challengesAdded: number;
  quizzesBefore: number;
  quizzesAfter: number;
  quizzesAdded: number;
  solutionsBefore: number;
  solutionsAfter: number;
  solutionsAdded: number;
  solutionsUpdated: number;
  changed: boolean;
}

export interface ImportSummary {
  mode: ImportMode;
  nextState: ProgressState;
  tracks: TrackImportDelta[];
  totals: {
    challengesAdded: number;
    quizzesAdded: number;
    solutionsAdded: number;
    solutionsUpdated: number;
    totalChallenges: number;
    totalQuizzes: number;
    totalSolutions: number;
    tracksAffected: number;
  };
  ignoredKeys: string[];
}

export interface ExportedProgressFile {
  blob: Blob;
  bytes: Uint8Array;
  filename: string;
  byteSize: number;
  rawByteSize: number;
  compressed: boolean;
}

export interface ProgressStats {
  challenges: number;
  quizzes: number;
  solutions: number;
  tracks: number;
  hasProgress: boolean;
}

const progressDataSchema = z.object({
  challenges: z.record(z.string(), z.literal(true)).default({}),
  challengeLanguages: z.record(z.string(), z.record(z.string(), z.literal(true))).default({}),
  language: z.record(z.string(), z.string()).default({}),
  provider: z.record(z.string(), z.string()).default({}),
  quizzes: z.record(z.string(), z.literal(true)).default({}),
  visited: z.record(z.string(), z.literal(true)).default({}),
  code: z.record(z.string(), z.record(z.string(), z.string())).default({}),
  quizAnswers: z.record(z.string(), z.record(z.string(), z.number().int().nonnegative())).default({}),
  lastLesson: z.record(z.string(), z.string()).default({}),
});

const envelopeSchema = z.object({
  format: z.literal(PROGRESS_FILE_FORMAT),
  schemaVersion: z.literal(PROGRESS_SCHEMA_VERSION),
  exportedAt: z.string().optional(),
  checksum: z.string().min(1).optional(),
  data: progressDataSchema,
});

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

/**
 * Deterministic JSON serialization with recursively sorted object keys so checksums
 * never depend on property insertion order.
 */
export function canonicalStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => (item === undefined ? 'null' : canonicalStringify(item))).join(',')}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, entryValue]) => entryValue !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries.map(([key, entryValue]) => `${JSON.stringify(key)}:${canonicalStringify(entryValue)}`).join(',')}}`;
}

/**
 * Computes the SHA-256 hex digest of a progress payload using canonical JSON serialization.
 */
export async function computeChecksum(data: unknown): Promise<string> {
  const encoded = new TextEncoder().encode(canonicalStringify(data));
  const digest = await globalThis.crypto.subtle.digest('SHA-256', toArrayBuffer(encoded));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function isGzip(bytes: Uint8Array): boolean {
  return bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
}

function concatChunks(chunks: Uint8Array[], totalLength: number): Uint8Array {
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result;
}

async function compressBytes(raw: Uint8Array): Promise<{ bytes: Uint8Array; compressed: boolean }> {
  if (typeof CompressionStream !== 'function') {
    return { bytes: raw, compressed: false };
  }
  const stream = new CompressionStream('gzip');
  const writer = stream.writable.getWriter();
  const reader = stream.readable.getReader();

  const writePromise = (async () => {
    try {
      await writer.write(new Uint8Array(toArrayBuffer(raw)));
      await writer.close();
    } catch {
      // Errors surface through the reader promise.
    }
  })();

  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    chunks.push(value);
    total += value.byteLength;
  }
  await writePromise;
  return { bytes: concatChunks(chunks, total), compressed: true };
}

async function decompressBytes(bytes: Uint8Array): Promise<{ bytes: Uint8Array; compressed: boolean }> {
  if (!isGzip(bytes)) {
    if (bytes.byteLength > MAX_IMPORT_RAW_BYTES) {
      throw new ProgressImportError('FILE_TOO_LARGE', `File exceeds the ${formatByteSize(MAX_IMPORT_RAW_BYTES)} limit.`);
    }
    return { bytes, compressed: false };
  }
  if (typeof DecompressionStream !== 'function') {
    throw new ProgressImportError('CORRUPT_ARCHIVE', 'This browser cannot decompress .constela archives.');
  }

  const stream = new DecompressionStream('gzip');
  const writer = stream.writable.getWriter();
  const reader = stream.readable.getReader();

  const writePromise = (async () => {
    try {
      await writer.write(new Uint8Array(toArrayBuffer(bytes)));
      await writer.close();
    } catch {
      // Surface corrupt archive errors from the reader side.
    }
  })();

  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      total += value.byteLength;
      if (total > MAX_IMPORT_RAW_BYTES) {
        await reader.cancel().catch(() => {});
        await writer.abort().catch(() => {});
        throw new ProgressImportError('FILE_TOO_LARGE', `Decompressed backup exceeds the ${formatByteSize(MAX_IMPORT_RAW_BYTES)} limit.`);
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof ProgressImportError) {
      throw error;
    }
    throw new ProgressImportError('CORRUPT_ARCHIVE', 'The backup archive is corrupted or could not be decompressed.');
  } finally {
    await writePromise;
  }

  return { bytes: concatChunks(chunks, total), compressed: true };
}

function splitCodeKey(codeKey: string): { lessonKey: string; language: LanguageId | undefined } {
  const hashIndex = codeKey.indexOf('#');
  if (hashIndex === -1) {
    return { lessonKey: codeKey, language: undefined };
  }
  return {
    lessonKey: codeKey.slice(0, hashIndex),
    language: codeKey.slice(hashIndex + 1) as LanguageId,
  };
}

function trackIdOfLessonKey(lessonKey: string): string {
  const slashIndex = lessonKey.indexOf('/');
  return slashIndex === -1 ? lessonKey : lessonKey.slice(0, slashIndex);
}

function sanitizeState(raw: ProgressState, catalog: readonly Track[]): { data: ProgressState; ignoredKeys: string[] } {
  const ignored = new Set<string>();
  const validLessons = new Set<string>();
  const validTracks = new Map<string, Set<string>>();
  for (const track of catalog) {
    const lessonIds = new Set<string>();
    for (const lesson of track.lessons) {
      validLessons.add(lesson.key);
      lessonIds.add(lesson.id);
    }
    validTracks.set(track.id, lessonIds);
  }
  const validLanguages = new Set<string>(Object.keys(LANGUAGES));
  const validProviders = new Set<string>(Object.keys(PROVIDERS));

  const challenges: Record<string, true> = {};
  for (const key of Object.keys(raw.challenges)) {
    if (validLessons.has(key)) {
      challenges[key] = true;
    } else {
      ignored.add(key);
    }
  }

  const challengeLanguages: Record<string, Record<LanguageId, true>> = {};
  for (const [key, langs] of Object.entries(raw.challengeLanguages)) {
    if (!validLessons.has(key)) {
      ignored.add(key);
      continue;
    }
    const kept = {} as Record<LanguageId, true>;
    for (const lang of Object.keys(langs)) {
      if (validLanguages.has(lang)) {
        kept[lang as LanguageId] = true;
      } else {
        ignored.add(`${key}#${lang}`);
      }
    }
    if (Object.keys(kept).length > 0) {
      challengeLanguages[key] = kept;
    }
  }

  const quizzes: Record<string, true> = {};
  for (const key of Object.keys(raw.quizzes)) {
    if (validLessons.has(key)) {
      quizzes[key] = true;
    } else {
      ignored.add(key);
    }
  }

  const visited: Record<string, true> = {};
  for (const key of Object.keys(raw.visited)) {
    if (validLessons.has(key)) {
      visited[key] = true;
    } else {
      ignored.add(key);
    }
  }

  const code: Record<string, ProjectFiles> = {};
  for (const [key, files] of Object.entries(raw.code)) {
    const { lessonKey, language } = splitCodeKey(key);
    if (validLessons.has(lessonKey) && (!language || validLanguages.has(language))) {
      code[key] = { ...files };
    } else {
      ignored.add(key);
    }
  }

  const quizAnswers: Record<string, Record<number, number>> = {};
  for (const [key, answers] of Object.entries(raw.quizAnswers)) {
    if (validLessons.has(key)) {
      quizAnswers[key] = { ...answers };
    } else {
      ignored.add(key);
    }
  }

  const language: Partial<Record<TrackId, LanguageId>> = {};
  for (const [trackId, lang] of Object.entries(raw.language)) {
    if (lang && validTracks.has(trackId) && validLanguages.has(lang)) {
      language[trackId as TrackId] = lang as LanguageId;
    } else {
      ignored.add(`track:${trackId}`);
    }
  }

  const provider: Partial<Record<TrackId, ProviderId>> = {};
  for (const [trackId, prov] of Object.entries(raw.provider)) {
    if (prov && validTracks.has(trackId) && validProviders.has(prov)) {
      provider[trackId as TrackId] = prov as ProviderId;
    } else {
      ignored.add(`track:${trackId}`);
    }
  }

  const lastLesson: Partial<Record<TrackId, string>> = {};
  for (const [trackId, lessonId] of Object.entries(raw.lastLesson)) {
    const lessonIds = validTracks.get(trackId);
    if (lessonId && lessonIds?.has(lessonId)) {
      lastLesson[trackId as TrackId] = lessonId;
    } else if (lessonId) {
      ignored.add(`${trackId}/${lessonId}`);
    }
  }

  return {
    data: { challenges, challengeLanguages, language, provider, quizzes, visited, code, quizAnswers, lastLesson },
    ignoredKeys: [...ignored].sort(),
  };
}

function normalizeQuizAnswers(raw: Record<string, Record<string, number>>): Record<string, Record<number, number>> {
  const normalized: Record<string, Record<number, number>> = {};
  for (const [lessonKey, answers] of Object.entries(raw)) {
    const numeric: Record<number, number> = {};
    for (const [indexKey, option] of Object.entries(answers)) {
      const index = Number(indexKey);
      if (Number.isInteger(index) && index >= 0) {
        numeric[index] = option;
      }
    }
    normalized[lessonKey] = numeric;
  }
  return normalized;
}

function toBytes(input: File | Uint8Array | ArrayBuffer): Promise<Uint8Array> {
  if (ArrayBuffer.isView(input)) {
    return Promise.resolve(new Uint8Array(input.buffer, input.byteOffset, input.byteLength));
  }
  if (input instanceof ArrayBuffer || Object.prototype.toString.call(input) === '[object ArrayBuffer]') {
    return Promise.resolve(new Uint8Array(input as ArrayBuffer));
  }
  return input.arrayBuffer().then((buffer) => new Uint8Array(buffer));
}

function formatDateStamp(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formats a byte count into a compact human-readable string (e.g. "3.4 KB").
 */
export function formatByteSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Builds a versioned, checksum-signed, gzip-compressed `.constela` backup file from progress state.
 * Falls back to uncompressed `.constela.json` if `CompressionStream` is unavailable.
 */
export async function exportProgressFile(state: ProgressState, now: Date = new Date()): Promise<ExportedProgressFile> {
  const checksum = await computeChecksum(state);
  const envelope: ProgressBackupEnvelope = {
    format: PROGRESS_FILE_FORMAT,
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    checksum,
    data: state,
  };
  const raw = new TextEncoder().encode(JSON.stringify(envelope));
  const { bytes, compressed } = await compressBytes(raw);
  const extension = compressed ? '.constela' : '.constela.json';
  const filename = `constela-progress-${formatDateStamp(now)}${extension}`;
  const mime = compressed ? 'application/octet-stream' : 'application/json';
  const blob = new Blob([toArrayBuffer(bytes)], { type: mime });
  return { blob, bytes, filename, byteSize: bytes.byteLength, rawByteSize: raw.byteLength, compressed };
}

/**
 * Parses, decompresses (if gzipped), validates with Zod, verifies integrity checksum,
 * migrates legacy keys, and removes unknown catalog entries from a backup file.
 */
export async function parseProgressFile(input: File | Uint8Array | ArrayBuffer, catalog: readonly Track[] = tracks): Promise<ParsedProgressBackup> {
  const rawInput = await toBytes(input);
  if (rawInput.byteLength > MAX_IMPORT_COMPRESSED_BYTES) {
    throw new ProgressImportError('FILE_TOO_LARGE', `File exceeds the ${formatByteSize(MAX_IMPORT_COMPRESSED_BYTES)} limit.`);
  }

  const { bytes: decompressed, compressed } = await decompressBytes(rawInput);

  let json: unknown;
  try {
    json = JSON.parse(new TextDecoder().decode(decompressed));
  } catch {
    throw new ProgressImportError('INVALID_JSON', 'The selected file is not valid JSON.');
  }

  if (typeof json !== 'object' || json === null || Array.isArray(json)) {
    throw new ProgressImportError('INVALID_SCHEMA', 'The backup file structure is invalid.');
  }

  const candidate = json as Record<string, unknown>;
  if (candidate.format !== PROGRESS_FILE_FORMAT) {
    throw new ProgressImportError('INVALID_SCHEMA', 'This file is not a Constela Mission progress backup.');
  }
  if (typeof candidate.schemaVersion === 'number' && candidate.schemaVersion !== PROGRESS_SCHEMA_VERSION) {
    throw new ProgressImportError('UNSUPPORTED_VERSION', `Backup schema version ${candidate.schemaVersion} is not supported by this version of Constela Mission.`);
  }

  const parsed = envelopeSchema.safeParse(json);
  if (!parsed.success) {
    throw new ProgressImportError('INVALID_SCHEMA', 'The backup file is missing required fields or contains invalid values.');
  }

  const checksumVerified = Boolean(parsed.data.checksum);
  if (parsed.data.checksum) {
    const actualChecksum = await computeChecksum(candidate.data);
    if (actualChecksum.toLowerCase() !== parsed.data.checksum.toLowerCase()) {
      throw new ProgressImportError('CHECKSUM_MISMATCH', 'Integrity check failed. The backup file appears to have been modified or corrupted.');
    }
  }

  const normalized: ProgressState = {
    challenges: parsed.data.data.challenges,
    challengeLanguages: parsed.data.data.challengeLanguages as Record<string, Record<LanguageId, true>>,
    language: parsed.data.data.language as Partial<Record<TrackId, LanguageId>>,
    provider: parsed.data.data.provider as Partial<Record<TrackId, ProviderId>>,
    quizzes: parsed.data.data.quizzes,
    visited: parsed.data.data.visited,
    code: parsed.data.data.code,
    quizAnswers: normalizeQuizAnswers(parsed.data.data.quizAnswers),
    lastLesson: parsed.data.data.lastLesson as Partial<Record<TrackId, string>>,
  };

  const migrated = migrateStateManagementProgress(normalized);
  const { data, ignoredKeys } = sanitizeState(migrated, catalog);

  return {
    data,
    exportedAt: parsed.data.exportedAt ?? '',
    checksumVerified,
    ignoredKeys,
    byteSize: rawInput.byteLength,
    compressed,
  };
}

function isCodeCompleted(state: ProgressState, codeKey: string): boolean {
  const { lessonKey, language } = splitCodeKey(codeKey);
  if (language) {
    return Boolean(state.challengeLanguages[lessonKey]?.[language]);
  }
  return Boolean(state.challenges[lessonKey]);
}

function areFilesEqual(a: ProjectFiles | undefined, b: ProjectFiles | undefined): boolean {
  if (!a || !b) {
    return a === b;
  }
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) {
    return false;
  }
  return keysA.every((key) => key in b && a[key] === b[key]);
}

/**
 * Merges incoming progress into local progress:
 * - Completed challenges, passed languages, quizzes, and visited flags are unioned.
 * - For saved code on the same key, a completed challenge solution beats an incomplete draft;
 *   on a tie, the incoming code wins.
 * - For quiz answers, a completed quiz beats an incomplete attempt; otherwise answers merge with incoming winning on tie.
 */
export function mergeProgress(local: ProgressState, incoming: ProgressState): ProgressState {
  const challenges: Record<string, true> = { ...local.challenges, ...incoming.challenges };
  const quizzes: Record<string, true> = { ...local.quizzes, ...incoming.quizzes };
  const visited: Record<string, true> = { ...local.visited, ...incoming.visited };

  const challengeLanguages: Record<string, Record<LanguageId, true>> = {};
  for (const key of new Set([...Object.keys(local.challengeLanguages), ...Object.keys(incoming.challengeLanguages)])) {
    challengeLanguages[key] = { ...local.challengeLanguages[key], ...incoming.challengeLanguages[key] };
  }

  const quizAnswers: Record<string, Record<number, number>> = {};
  for (const key of new Set([...Object.keys(local.quizAnswers), ...Object.keys(incoming.quizAnswers)])) {
    const localDone = Boolean(local.quizzes[key]);
    const incomingDone = Boolean(incoming.quizzes[key]);
    if (localDone && !incomingDone) {
      quizAnswers[key] = { ...local.quizAnswers[key] };
    } else if (incomingDone && !localDone) {
      quizAnswers[key] = { ...incoming.quizAnswers[key] };
    } else {
      quizAnswers[key] = { ...local.quizAnswers[key], ...incoming.quizAnswers[key] };
    }
  }

  const code: Record<string, ProjectFiles> = {};
  for (const codeKey of new Set([...Object.keys(local.code), ...Object.keys(incoming.code)])) {
    const hasLocal = codeKey in local.code;
    const hasIncoming = codeKey in incoming.code;
    if (hasLocal && !hasIncoming) {
      code[codeKey] = { ...local.code[codeKey] };
    } else if (!hasLocal && hasIncoming) {
      code[codeKey] = { ...incoming.code[codeKey] };
    } else {
      const localDone = isCodeCompleted(local, codeKey);
      const incomingDone = isCodeCompleted(incoming, codeKey);
      code[codeKey] = localDone && !incomingDone ? { ...local.code[codeKey] } : { ...incoming.code[codeKey] };
    }
  }

  return {
    challenges,
    challengeLanguages,
    language: { ...local.language, ...incoming.language },
    provider: { ...local.provider, ...incoming.provider },
    quizzes,
    visited,
    code,
    quizAnswers,
    lastLesson: { ...local.lastLesson, ...incoming.lastLesson },
  };
}

/**
 * Counts global progress metrics for displaying current browser state before export/import.
 */
export function countProgressStats(state: ProgressState): ProgressStats {
  const challenges = Object.keys(state.challenges).length;
  const quizzes = Object.keys(state.quizzes).length;
  const solutions = Object.keys(state.code).length;
  const visited = Object.keys(state.visited).length;
  const trackIds = new Set<string>([
    ...Object.keys(state.challenges).map(trackIdOfLessonKey),
    ...Object.keys(state.quizzes).map(trackIdOfLessonKey),
    ...Object.keys(state.code).map((key) => trackIdOfLessonKey(splitCodeKey(key).lessonKey)),
    ...Object.keys(state.visited).map(trackIdOfLessonKey),
  ]);
  return {
    challenges,
    quizzes,
    solutions,
    tracks: trackIds.size,
    hasProgress: challenges > 0 || quizzes > 0 || solutions > 0 || visited > 0,
  };
}

/**
 * Computes the resulting state and per-track diff summary for a Merge or Replace import.
 */
export function summarizeImport(
  local: ProgressState,
  incoming: ProgressState,
  mode: ImportMode,
  ignoredKeys: string[] = [],
  catalog: readonly Track[] = tracks,
): ImportSummary {
  const nextState = mode === 'merge' ? mergeProgress(local, incoming) : incoming;
  const orderedTracks = [...catalog].sort((a, b) => a.order - b.order);

  const trackDeltas: TrackImportDelta[] = [];
  let challengesAddedTotal = 0;
  let quizzesAddedTotal = 0;
  let solutionsAddedTotal = 0;
  let solutionsUpdatedTotal = 0;
  let totalChallenges = 0;
  let totalQuizzes = 0;
  let totalSolutions = 0;

  for (const track of orderedTracks) {
    const prefix = `${track.id}/`;
    const challengesBefore = Object.keys(local.challenges).filter((key) => key.startsWith(prefix)).length;
    const challengesAfterKeys = Object.keys(nextState.challenges).filter((key) => key.startsWith(prefix));
    const challengesAfter = challengesAfterKeys.length;
    const challengesAdded = challengesAfterKeys.filter((key) => !(key in local.challenges)).length;

    const quizzesBefore = Object.keys(local.quizzes).filter((key) => key.startsWith(prefix)).length;
    const quizzesAfterKeys = Object.keys(nextState.quizzes).filter((key) => key.startsWith(prefix));
    const quizzesAfter = quizzesAfterKeys.length;
    const quizzesAdded = quizzesAfterKeys.filter((key) => !(key in local.quizzes)).length;

    const solutionsBefore = Object.keys(local.code).filter((key) => key.startsWith(prefix)).length;
    const solutionsAfterKeys = Object.keys(nextState.code).filter((key) => key.startsWith(prefix));
    const solutionsAfter = solutionsAfterKeys.length;
    const solutionsAdded = solutionsAfterKeys.filter((key) => !(key in local.code)).length;
    const solutionsUpdated = solutionsAfterKeys.filter((key) => key in local.code && !areFilesEqual(local.code[key], nextState.code[key])).length;

    const changed = challengesAdded > 0 || quizzesAdded > 0 || solutionsAdded > 0 || solutionsUpdated > 0 || challengesAfter !== challengesBefore || quizzesAfter !== quizzesBefore || solutionsAfter !== solutionsBefore;

    if (challengesAfter === 0 && quizzesAfter === 0 && solutionsAfter === 0 && !changed) {
      continue;
    }

    challengesAddedTotal += challengesAdded;
    quizzesAddedTotal += quizzesAdded;
    solutionsAddedTotal += solutionsAdded;
    solutionsUpdatedTotal += solutionsUpdated;
    totalChallenges += challengesAfter;
    totalQuizzes += quizzesAfter;
    totalSolutions += solutionsAfter;

    trackDeltas.push({
      trackId: track.id,
      title: track.title,
      challengesBefore,
      challengesAfter,
      challengesAdded,
      quizzesBefore,
      quizzesAfter,
      quizzesAdded,
      solutionsBefore,
      solutionsAfter,
      solutionsAdded,
      solutionsUpdated,
      changed,
    });
  }

  return {
    mode,
    nextState,
    tracks: trackDeltas,
    totals: {
      challengesAdded: challengesAddedTotal,
      quizzesAdded: quizzesAddedTotal,
      solutionsAdded: solutionsAddedTotal,
      solutionsUpdated: solutionsUpdatedTotal,
      totalChallenges,
      totalQuizzes,
      totalSolutions,
      tracksAffected: trackDeltas.filter((track) => track.changed).length,
    },
    ignoredKeys,
  };
}
