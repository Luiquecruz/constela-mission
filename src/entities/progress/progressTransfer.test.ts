import { beforeEach, describe, expect, it } from 'vitest';
import { tracks, type LanguageId, type Track, type TrackId } from '@/content';
import { codeKeyFor, progress, type ProgressState } from './progressStore';
import {
  MAX_IMPORT_COMPRESSED_BYTES,
  PROGRESS_FILE_FORMAT,
  PROGRESS_SCHEMA_VERSION,
  ProgressImportError,
  canonicalStringify,
  computeChecksum,
  countProgressStats,
  exportProgressFile,
  mergeProgress,
  parseProgressFile,
  summarizeImport,
} from './progressTransfer';

const EMPTY_STATE: ProgressState = {
  challenges: {},
  challengeLanguages: {},
  language: {},
  provider: {},
  quizzes: {},
  visited: {},
  code: {},
  quizAnswers: {},
  lastLesson: {},
};

function makeTrack(id: string, title: string, order: number, lessonIds: string[]): Track {
  const lessons = lessonIds.map((lessonId, idx) => ({
    key: `${id}/${lessonId}`,
    id: lessonId,
    folder: '',
    trackId: id as TrackId,
    moduleId: `${id}-mod-1`,
    title: `Lesson ${idx + 1}`,
    summary: '',
    level: 'beginner' as const,
    tags: [],
    hasChallenge: true,
    hasQuiz: true,
  }));
  return {
    id: id as TrackId,
    engine: 'typescript',
    languages: [],
    providers: [],
    order,
    title,
    monogram: title[0],
    description: '',
    version: '1.0',
    modules: [],
    lessons,
  };
}

const catalog: Track[] = [
  makeTrack('alpha', 'Alpha Mission', 1, ['intro', 'hooks', 'state']),
  makeTrack('beta', 'Beta Mission', 2, ['basics', 'async']),
  makeTrack('react-state', 'State Management', 3, ['local-state-and-derived-values']),
];

describe('progressTransfer', () => {
  beforeEach(() => {
    localStorage.clear();
    progress.resetAll();
  });

  it('produces identical canonical JSON regardless of object key order', () => {
    const a = { z: 1, a: { d: 2, c: 3 }, m: undefined };
    const b = { a: { c: 3, d: 2 }, z: 1 };
    expect(canonicalStringify(a)).toBe(canonicalStringify(b));
  });

  it('exports a compressed .constela backup and restores state losslessly', async () => {
    const state: ProgressState = {
      challenges: {
        'alpha/intro': true,
        'beta/basics': true,
      },
      challengeLanguages: {
        'beta/basics': { python: true, node: true } as Record<LanguageId, true>,
      },
      language: { beta: 'python' },
      provider: {},
      quizzes: { 'alpha/intro': true },
      visited: { 'alpha/intro': true, 'alpha/hooks': true, 'beta/basics': true },
      code: {
        'alpha/intro': { 'main.ts': 'export const answer = 42;\n'.repeat(12) },
        [codeKeyFor('beta/basics', 'python')]: { 'main.py': 'print("ok")\n'.repeat(10) },
        [codeKeyFor('beta/basics', 'node')]: { 'main.ts': 'console.log("ok");\n'.repeat(10) },
      },
      quizAnswers: {
        'alpha/intro': { 0: 2, 1: 0 },
      },
      lastLesson: { alpha: 'hooks', beta: 'basics' },
    };

    const exported = await exportProgressFile(state, new Date('2026-12-27T12:00:00.000Z'));
    expect(exported.filename).toBe(exported.compressed ? 'constela-progress-2026-12-27.constela' : 'constela-progress-2026-12-27.constela.json');
    if (exported.compressed) {
      expect(exported.bytes[0]).toBe(0x1f);
      expect(exported.bytes[1]).toBe(0x8b);
      expect(exported.byteSize).toBeLessThan(exported.rawByteSize);
    }

    const parsed = await parseProgressFile(exported.bytes, catalog);
    expect(parsed.checksumVerified).toBe(true);
    expect(parsed.ignoredKeys).toEqual([]);
    expect(parsed.exportedAt).toBe('2026-12-27T12:00:00.000Z');
    expect(parsed.data).toEqual(state);

    progress.applyImported(parsed.data);
    expect(progress.getState()).toEqual(state);
    expect(JSON.parse(localStorage.getItem('constela:progress:v1')!)).toEqual(state);
  });

  it('accepts plain .json backups without checksum and marks checksumVerified false', async () => {
    const plain = JSON.stringify({
      format: PROGRESS_FILE_FORMAT,
      schemaVersion: PROGRESS_SCHEMA_VERSION,
      data: {
        challenges: { 'alpha/intro': true },
        code: { 'alpha/intro': { 'main.ts': 'export const ok = true;' } },
      },
    });
    const parsed = await parseProgressFile(new TextEncoder().encode(plain), catalog);
    expect(parsed.compressed).toBe(false);
    expect(parsed.checksumVerified).toBe(false);
    expect(parsed.data.challenges).toEqual({ 'alpha/intro': true });
    expect(parsed.data.code['alpha/intro']).toEqual({ 'main.ts': 'export const ok = true;' });
  });

  it('rejects tampered checksums', async () => {
    const data: ProgressState = { ...EMPTY_STATE, challenges: { 'alpha/intro': true } };
    const checksum = await computeChecksum(data);
    const tampered = JSON.stringify({
      format: PROGRESS_FILE_FORMAT,
      schemaVersion: PROGRESS_SCHEMA_VERSION,
      checksum,
      data: { ...data, challenges: { 'alpha/intro': true, 'alpha/hooks': true } },
    });

    await expect(parseProgressFile(new TextEncoder().encode(tampered), catalog)).rejects.toMatchObject({
      code: 'CHECKSUM_MISMATCH',
    });
  });

  it('rejects invalid JSON, invalid schema, unsupported versions, corrupt gzip, and oversized files', async () => {
    await expect(parseProgressFile(new TextEncoder().encode('{not-json'), catalog)).rejects.toMatchObject({
      code: 'INVALID_JSON',
    });

    const wrongFormat = JSON.stringify({ format: 'other-app', schemaVersion: 1, data: {} });
    await expect(parseProgressFile(new TextEncoder().encode(wrongFormat), catalog)).rejects.toMatchObject({
      code: 'INVALID_SCHEMA',
    });

    const futureVersion = JSON.stringify({ format: PROGRESS_FILE_FORMAT, schemaVersion: 99, data: {} });
    await expect(parseProgressFile(new TextEncoder().encode(futureVersion), catalog)).rejects.toMatchObject({
      code: 'UNSUPPORTED_VERSION',
    });

    const badGzip = new Uint8Array([0x1f, 0x8b, 0x08, 0x00, 0xde, 0xad, 0xbe, 0xef]);
    await expect(parseProgressFile(badGzip, catalog)).rejects.toMatchObject({
      code: 'CORRUPT_ARCHIVE',
    });

    const oversized = new Uint8Array(MAX_IMPORT_COMPRESSED_BYTES + 1);
    await expect(parseProgressFile(oversized, catalog)).rejects.toBeInstanceOf(ProgressImportError);
    await expect(parseProgressFile(oversized, catalog)).rejects.toMatchObject({
      code: 'FILE_TOO_LARGE',
    });
  });

  it('migrates legacy react-state keys during import', async () => {
    const legacyKey = 'react-state/local-state-and-derived-values';
    const draft = { 'App.jsx': 'export default function App() { return null; }' };
    const data: ProgressState = {
      ...EMPTY_STATE,
      challenges: { [legacyKey]: true },
      code: { [legacyKey]: draft },
    };
    const exported = await exportProgressFile(data);
    const parsed = await parseProgressFile(exported.bytes, catalog);

    expect(parsed.data.code[`${legacyKey}#react`]).toEqual(draft);
    expect(parsed.data.code[legacyKey]).toBeUndefined();
    expect(parsed.data.challengeLanguages[legacyKey]).toEqual({ react: true });
  });

  it('sanitizes unknown lesson and track keys and reports them in ignoredKeys', async () => {
    const data: ProgressState = {
      ...EMPTY_STATE,
      challenges: { 'alpha/intro': true, 'ghost/removed': true },
      code: {
        'alpha/intro': { 'main.ts': 'ok' },
        'alpha/deleted': { 'main.ts': 'old' },
      },
      lastLesson: { alpha: 'intro', beta: 'nonexistent' },
    };
    const exported = await exportProgressFile(data);
    const parsed = await parseProgressFile(exported.bytes, catalog);

    expect(parsed.data.challenges).toEqual({ 'alpha/intro': true });
    expect(parsed.data.code).toEqual({ 'alpha/intro': { 'main.ts': 'ok' } });
    expect(parsed.data.lastLesson).toEqual({ alpha: 'intro' });
    expect(parsed.ignoredKeys).toEqual(['alpha/deleted', 'beta/nonexistent', 'ghost/removed']);
  });

  it('merges progress according to completion-priority conflict rules', () => {
    const local: ProgressState = {
      challenges: { 'alpha/intro': true, 'beta/basics': true },
      challengeLanguages: {
        'beta/basics': { python: true } as Record<LanguageId, true>,
      },
      language: { alpha: 'node' },
      provider: {},
      quizzes: { 'alpha/intro': true },
      visited: { 'alpha/intro': true, 'alpha/hooks': true },
      code: {
        // Completed locally, incomplete incoming -> keep local
        'alpha/intro': { 'main.ts': 'local-complete' },
        // Incomplete locally, completed incoming -> take incoming
        'alpha/hooks': { 'main.ts': 'local-draft' },
        // Both incomplete -> take incoming
        'alpha/state': { 'main.ts': 'local-wip' },
        // Multi-language: python done locally, node done incoming
        'beta/basics#python': { 'main.py': 'py-local-done' },
        'beta/basics#node': { 'main.ts': 'node-local-draft' },
      },
      quizAnswers: {
        // Completed locally, incomplete incoming -> keep local
        'alpha/intro': { 0: 1, 1: 2 },
        // Incomplete locally, completed incoming -> take incoming
        'alpha/hooks': { 0: 0 },
      },
      lastLesson: { alpha: 'intro' },
    };

    const incoming: ProgressState = {
      challenges: { 'alpha/hooks': true, 'beta/basics': true },
      challengeLanguages: {
        'beta/basics': { node: true } as Record<LanguageId, true>,
      },
      language: { beta: 'python' },
      provider: {},
      quizzes: { 'alpha/hooks': true },
      visited: { 'alpha/state': true, 'beta/async': true },
      code: {
        'alpha/intro': { 'main.ts': 'incoming-draft' },
        'alpha/hooks': { 'main.ts': 'incoming-complete' },
        'alpha/state': { 'main.ts': 'incoming-wip' },
        'beta/basics#python': { 'main.py': 'py-incoming-draft' },
        'beta/basics#node': { 'main.ts': 'node-incoming-done' },
        'beta/async': { 'main.ts': 'async-new' },
      },
      quizAnswers: {
        'alpha/intro': { 0: 0 },
        'alpha/hooks': { 0: 2, 1: 1 },
      },
      lastLesson: { beta: 'async' },
    };

    const merged = mergeProgress(local, incoming);
    expect(merged.challenges).toEqual({ 'alpha/intro': true, 'alpha/hooks': true, 'beta/basics': true });
    expect(merged.challengeLanguages['beta/basics']).toEqual({ python: true, node: true });
    expect(merged.code['alpha/intro']).toEqual({ 'main.ts': 'local-complete' });
    expect(merged.code['alpha/hooks']).toEqual({ 'main.ts': 'incoming-complete' });
    expect(merged.code['alpha/state']).toEqual({ 'main.ts': 'incoming-wip' });
    expect(merged.code['beta/basics#python']).toEqual({ 'main.py': 'py-local-done' });
    expect(merged.code['beta/basics#node']).toEqual({ 'main.ts': 'node-incoming-done' });
    expect(merged.code['beta/async']).toEqual({ 'main.ts': 'async-new' });
    expect(merged.quizAnswers['alpha/intro']).toEqual({ 0: 1, 1: 2 });
    expect(merged.quizAnswers['alpha/hooks']).toEqual({ 0: 2, 1: 1 });
    expect(merged.language).toEqual({ alpha: 'node', beta: 'python' });
    expect(merged.lastLesson).toEqual({ alpha: 'intro', beta: 'async' });

    const summary = summarizeImport(local, incoming, 'merge', [], catalog);
    expect(summary.totals.challengesAdded).toBe(1);
    expect(summary.totals.quizzesAdded).toBe(1);
    expect(summary.totals.solutionsAdded).toBe(1);
    expect(summary.totals.solutionsUpdated).toBe(3);
  });

  it('replaces all local data cleanly in replace mode', () => {
    const local: ProgressState = {
      ...EMPTY_STATE,
      challenges: { 'alpha/intro': true },
      code: { 'alpha/intro': { 'main.ts': 'stale' } },
    };
    const incoming: ProgressState = {
      ...EMPTY_STATE,
      challenges: { 'beta/basics': true },
      code: { 'beta/basics': { 'main.ts': 'fresh' } },
    };

    const summary = summarizeImport(local, incoming, 'replace', [], catalog);
    expect(summary.nextState).toEqual(incoming);
    expect(summary.totals.totalChallenges).toBe(1);
    expect(summary.totals.totalSolutions).toBe(1);
  });

  it('works end-to-end against the real Constela Mission track catalog', async () => {
    const sampleTrack = tracks.find((track) => track.lessons.some((lesson) => lesson.hasChallenge));
    expect(sampleTrack).toBeDefined();
    const sampleLesson = sampleTrack!.lessons.find((lesson) => lesson.hasChallenge)!;
    const state: ProgressState = {
      ...EMPTY_STATE,
      challenges: { [sampleLesson.key]: true },
      visited: { [sampleLesson.key]: true },
      code: { [sampleLesson.key]: { 'solution.ts': 'export const ok = true;' } },
      lastLesson: { [sampleTrack!.id]: sampleLesson.id },
    };
    const exported = await exportProgressFile(state);
    const parsed = await parseProgressFile(exported.bytes);
    expect(parsed.ignoredKeys).toEqual([]);
    expect(parsed.data).toEqual(state);
    expect(countProgressStats(parsed.data)).toEqual({
      challenges: 1,
      quizzes: 0,
      solutions: 1,
      tracks: 1,
      hasProgress: true,
    });
  });
});
