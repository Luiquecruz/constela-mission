import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createElement } from 'react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { tracks } from '@/content';
import { PROGRESS_FILE_FORMAT, PROGRESS_SCHEMA_VERSION, computeChecksum, progress } from '@/entities/progress';
import { SaveProgressButton } from './SaveProgressButton';

const STORAGE_KEY = 'constela:progress:v1';

let capturedBlob: Blob | null = null;
let capturedFilename = '';

beforeAll(() => {
  if (typeof HTMLDialogElement !== 'undefined') {
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function close() {
      if (!this.open) {
        return;
      }
      this.open = false;
      this.dispatchEvent(new Event('close'));
    };
  }
});

beforeEach(() => {
  localStorage.clear();
  progress.resetAll();
  capturedBlob = null;
  capturedFilename = '';

  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('prefers-reduced-motion'),
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }));

  URL.createObjectURL = vi.fn((blob: Blob) => {
    capturedBlob = blob;
    return 'blob:constela-test';
  });
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    capturedFilename = this.download;
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function pickSampleLessons() {
  const challengeTracks = tracks.filter((track) => track.lessons.some((lesson) => lesson.hasChallenge));
  const trackA = challengeTracks[0];
  const trackB = challengeTracks[1];
  const lessonA1 = trackA.lessons.find((lesson) => lesson.hasChallenge)!;
  const lessonAQuiz = trackA.lessons.find((lesson) => lesson.hasQuiz) ?? lessonA1;
  const lessonB1 = trackB.lessons.find((lesson) => lesson.hasChallenge)!;
  const lessonB2 = trackB.lessons.find((lesson) => lesson.hasChallenge && lesson.key !== lessonB1.key) ?? lessonB1;
  return { trackA, trackB, lessonA1, lessonAQuiz, lessonB1, lessonB2 };
}

describe('ProgressTransferDialog (integrated)', () => {
  it('exports progress, previews per-mission deltas, merges solutions safely, and persists immediately', async () => {
    const user = userEvent.setup();
    const { trackA, trackB, lessonA1, lessonAQuiz, lessonB1, lessonB2 } = pickSampleLessons();

    progress.markChallenge(lessonA1.key);
    progress.saveCode(lessonA1.key, { 'main.ts': 'export const completedA = true;' });
    progress.markQuiz(lessonAQuiz.key);
    progress.answerQuiz(lessonAQuiz.key, 0, 1);
    progress.markChallenge(lessonB1.key);
    progress.saveCode(lessonB1.key, { 'main.ts': 'export const completedB = true;' });

    render(createElement(SaveProgressButton));

    await user.click(screen.getByRole('button', { name: 'Save or restore progress' }));
    expect(screen.getByRole('heading', { name: 'Save & restore progress' })).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Export progress' }));
    await waitFor(() => expect(capturedBlob).not.toBeNull());
    expect(capturedFilename).toMatch(/^constela-progress-\d{4}-\d{2}-\d{2}\.constela(\.json)?$/);
    expect(screen.getByText(capturedFilename)).toBeTruthy();

    const exportedBytes = new Uint8Array(await capturedBlob!.arrayBuffer());
    const backupFile = new File([exportedBytes], capturedFilename, { type: capturedBlob!.type });

    // Simulate a second device with a local draft on lessonA1 and its own completed challenge on lessonB2.
    progress.resetAll();
    progress.saveCode(lessonA1.key, { 'main.ts': 'export const localIncompleteDraft = false;' });
    progress.markChallenge(lessonB2.key);
    progress.saveCode(lessonB2.key, { 'main.ts': 'export const localB2Done = true;' });

    const fileInput = screen.getByLabelText('Import backup file');
    fireEvent.change(fileInput, { target: { files: [backupFile] } });

    await waitFor(() => expect(screen.getByText('Integrity verified')).toBeTruthy());
    expect(screen.getByText(trackA.title)).toBeTruthy();
    expect(screen.getByText(trackB.title)).toBeTruthy();

    // Toggle Replace and back to Merge before confirming.
    await user.click(screen.getByLabelText(/Replace all current progress/));
    await user.click(screen.getByLabelText(/Merge with current progress/));

    await user.click(screen.getByRole('button', { name: 'Import progress' }));

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Progress imported' })).toBeTruthy());
    const summaryRegion = screen.getByRole('heading', { name: 'Progress imported' }).closest('div')!;
    expect(within(summaryRegion).getByText(/Added 2 challenges/)).toBeTruthy();

    // Verify immediate reactive state AND localStorage persistence without waiting for debounce.
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(progress.getState().challenges[lessonA1.key]).toBe(true);
    expect(progress.getState().challenges[lessonB1.key]).toBe(true);
    expect(progress.getState().challenges[lessonB2.key]).toBe(true);
    expect(progress.getState().code[lessonA1.key]).toEqual({ 'main.ts': 'export const completedA = true;' });
    expect(progress.getState().code[lessonB2.key]).toEqual({ 'main.ts': 'export const localB2Done = true;' });
    expect(progress.getState().quizzes[lessonAQuiz.key]).toBe(true);
    expect(progress.getState().quizAnswers[lessonAQuiz.key]).toEqual({ 0: 1 });
    expect(stored.code[lessonA1.key]).toEqual({ 'main.ts': 'export const completedA = true;' });
    expect(stored.code[lessonB2.key]).toEqual({ 'main.ts': 'export const localB2Done = true;' });
  });

  it('replaces all local progress when Replace mode is selected', async () => {
    const user = userEvent.setup();
    const { lessonA1, lessonB2 } = pickSampleLessons();

    progress.markChallenge(lessonA1.key);
    progress.saveCode(lessonA1.key, { 'main.ts': 'export const fromBackup = true;' });
    const exported = await fetchBackup(progress.getState());

    progress.resetAll();
    progress.markChallenge(lessonB2.key);
    progress.saveCode(lessonB2.key, { 'main.ts': 'export const shouldBeRemoved = true;' });

    render(createElement(SaveProgressButton));
    await user.click(screen.getByRole('button', { name: 'Save or restore progress' }));
    fireEvent.change(screen.getByLabelText('Import backup file'), { target: { files: [exported] } });

    await waitFor(() => expect(screen.getByText('Integrity verified')).toBeTruthy());
    await user.click(screen.getByLabelText(/Replace all current progress/));
    await user.click(screen.getByRole('button', { name: 'Import progress' }));

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Progress imported' })).toBeTruthy());
    expect(progress.getState().challenges[lessonA1.key]).toBe(true);
    expect(progress.getState().challenges[lessonB2.key]).toBeUndefined();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).code[lessonB2.key]).toBeUndefined();
  });

  it('shows an error alert and leaves localStorage untouched when checksum verification fails', async () => {
    const user = userEvent.setup();
    const { lessonA1, lessonB1 } = pickSampleLessons();

    progress.markChallenge(lessonA1.key);
    progress.saveCode(lessonA1.key, { 'main.ts': 'export const untouched = true;' });
    const beforeRaw = localStorage.getItem(STORAGE_KEY);

    const validData = {
      challenges: { [lessonB1.key]: true },
      challengeLanguages: {},
      language: {},
      provider: {},
      quizzes: {},
      visited: {},
      code: {},
      quizAnswers: {},
      lastLesson: {},
    };
    const checksum = await computeChecksum(validData);
    const tampered = JSON.stringify({
      format: PROGRESS_FILE_FORMAT,
      schemaVersion: PROGRESS_SCHEMA_VERSION,
      checksum,
      data: { ...validData, challenges: { [lessonB1.key]: true, [lessonA1.key]: true } },
    });
    const badFile = new File([tampered], 'tampered.json', { type: 'application/json' });

    render(createElement(SaveProgressButton));
    await user.click(screen.getByRole('button', { name: 'Save or restore progress' }));
    fireEvent.change(screen.getByLabelText('Import backup file'), { target: { files: [badFile] } });

    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect(screen.getByText(/Integrity check failed/)).toBeTruthy();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(beforeRaw);
    expect(progress.getState().code[lessonA1.key]).toEqual({ 'main.ts': 'export const untouched = true;' });
  });
});

async function fetchBackup(state: ReturnType<typeof progress.getState>): Promise<File> {
  const { exportProgressFile } = await import('@/entities/progress');
  const exported = await exportProgressFile(state);
  return new File([new Uint8Array(exported.bytes)], exported.filename, { type: exported.blob.type });
}
