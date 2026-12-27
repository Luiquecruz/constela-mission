import clsx from 'clsx';
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  ProgressImportError,
  countProgressStats,
  exportProgressFile,
  formatByteSize,
  parseProgressFile,
  progress,
  summarizeImport,
  useProgress,
  type ImportMode,
  type ImportSummary,
  type ParsedProgressBackup,
  type TrackImportDelta,
} from '@/entities/progress';
import { ProgressBar } from '@/shared/ui/ProgressBar';
import { SUCCESS_BADGE_CLASS, buttonClass, iconButtonClass, tagClass } from '@/shared/ui/classNames';
import { AlertIcon, CheckIcon, CrossIcon, DownloadIcon, UploadIcon } from '@/shared/ui/icons';

interface ProgressTransferDialogProps {
  open: boolean;
  onClose(): void;
}

type DialogStep = 'home' | 'preview' | 'importing' | 'done';

interface ExportFeedback {
  filename: string;
  byteSize: number;
  rawByteSize: number;
  compressed: boolean;
}

interface PreviewState {
  filename: string;
  parsed: ParsedProgressBackup;
}

const IMPORT_STEPS = ['Verifying file integrity', 'Applying progress & solutions', 'Syncing workspace'] as const;
const STEP_DELAY_MS = 180;

const isOutsideDialog = (event: PointerEvent, dialog: HTMLDialogElement): boolean => {
  const rect = dialog.getBoundingClientRect();
  return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
};

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function formatExportDate(iso: string): string {
  if (!iso) {
    return 'Unknown date';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return 'Unknown date';
  }
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

function describeError(error: unknown): string {
  if (error instanceof ProgressImportError) {
    return error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'Could not read the selected file. Make sure it is a valid Constela Mission backup.';
}

/**
 * Native modal dialog to export and import localStorage learner progress as a lightweight
 * compressed `.constela` file (also accepting plain `.json` backups).
 */
export function ProgressTransferDialog({ open, onClose }: ProgressTransferDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const state = useProgress();

  const [step, setStep] = useState<DialogStep>('home');
  const [exporting, setExporting] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<ExportFeedback | null>(null);
  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [mode, setMode] = useState<ImportMode>('merge');
  const [importStage, setImportStage] = useState(0);
  const [appliedSummary, setAppliedSummary] = useState<ImportSummary | null>(null);

  const localStats = useMemo(() => countProgressStats(state), [state]);

  const clearTimers = useCallback(() => {
    for (const timer of timersRef.current) {
      clearTimeout(timer);
    }
    timersRef.current = [];
  }, []);

  const resetDialogState = useCallback(() => {
    clearTimers();
    setStep('home');
    setExporting(false);
    setExportFeedback(null);
    setDragging(false);
    setParsing(false);
    setError(null);
    setPreview(null);
    setMode('merge');
    setImportStage(0);
    setAppliedSummary(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [clearTimers]);

  useEffect(() => clearTimers, [clearTimers]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      resetDialogState();
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, resetDialogState]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) {
      return;
    }
    let pressedOutside = false;
    const onPointerDown = (event: PointerEvent) => {
      pressedOutside = isOutsideDialog(event, dialog);
    };
    const onPointerUp = (event: PointerEvent) => {
      if (pressedOutside && isOutsideDialog(event, dialog)) {
        dialog.close();
      }
      pressedOutside = false;
    };
    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const previewSummary = useMemo(() => {
    if (!preview) {
      return null;
    }
    return summarizeImport(state, preview.parsed.data, mode, preview.parsed.ignoredKeys);
  }, [preview, state, mode]);

  const handleClose = () => {
    resetDialogState();
    onClose();
  };

  const handleExport = async () => {
    if (exporting || !localStats.hasProgress) {
      return;
    }
    setExporting(true);
    setError(null);
    try {
      const exported = await exportProgressFile(progress.getState());
      const url = URL.createObjectURL(exported.blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = exported.filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setExportFeedback({
        filename: exported.filename,
        byteSize: exported.byteSize,
        rawByteSize: exported.rawByteSize,
        compressed: exported.compressed,
      });
    } catch (exportError) {
      setError(describeError(exportError));
    } finally {
      setExporting(false);
    }
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) {
      return;
    }
    setParsing(true);
    setError(null);
    try {
      const parsed = await parseProgressFile(file);
      setPreview({ filename: file.name, parsed });
      setMode('merge');
      setStep('preview');
    } catch (importError) {
      setError(describeError(importError));
    } finally {
      setParsing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    void handleFile(event.target.files?.[0]);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    void handleFile(event.dataTransfer.files?.[0]);
  };

  const handleConfirmImport = () => {
    if (!preview) {
      return;
    }
    const summary = summarizeImport(progress.getState(), preview.parsed.data, mode, preview.parsed.ignoredKeys);
    setAppliedSummary(summary);
    setStep('importing');
    setImportStage(0);
    clearTimers();

    if (prefersReducedMotion()) {
      progress.applyImported(summary.nextState);
      setImportStage(IMPORT_STEPS.length);
      setStep('done');
      return;
    }

    const t1 = setTimeout(() => {
      setImportStage(1);
    }, STEP_DELAY_MS);
    const t2 = setTimeout(() => {
      progress.applyImported(summary.nextState);
      setImportStage(2);
    }, STEP_DELAY_MS * 2);
    const t3 = setTimeout(() => {
      setImportStage(IMPORT_STEPS.length);
      setStep('done');
    }, STEP_DELAY_MS * 3);
    timersRef.current = [t1, t2, t3];
  };

  const savingsPercent =
    exportFeedback && exportFeedback.compressed && exportFeedback.rawByteSize > 0
      ? Math.max(0, Math.round((1 - exportFeedback.byteSize / exportFeedback.rawByteSize) * 100))
      : 0;

  const progressPercent = step === 'done' ? 100 : importStage === 0 ? 25 : importStage === 1 ? 65 : 100;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="progress-transfer-title"
      onClose={handleClose}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="m-auto w-[min(600px,calc(100%-2rem))] max-h-[min(85dvh,760px)] flex-col overflow-hidden rounded-[14px] border border-line-strong bg-panel p-0 text-ink shadow-float backdrop:bg-scrim backdrop:backdrop-blur-[2px] open:flex"
    >
      <header className="flex flex-none items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h1 id="progress-transfer-title" className="m-0 text-lg font-semibold tracking-[-0.01em]">
            Save &amp; restore progress
          </h1>
          <p className="m-0 mt-0.5 text-xs text-ink-faint">Export or import your local browser progress across devices</p>
        </div>
        <button type="button" className={iconButtonClass()} onClick={() => dialogRef.current?.close()} aria-label="Close" title="Close">
          <CrossIcon />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        {step === 'home' && (
          <div className="flex flex-col gap-5">
            {error && (
              <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger/10 px-3.5 py-3 text-xs/relaxed text-danger-soft">
                <AlertIcon className="mt-0.5 size-4 flex-none text-danger" />
                <div className="flex-1">
                  <strong className="block font-semibold text-ink">Import failed</strong>
                  <span>{error}</span>
                </div>
              </div>
            )}

            <section className="rounded-xl border border-line bg-void/50 p-4">
              <div>
                <h2 className="m-0 text-sm font-semibold text-ink">Export progress</h2>
                <p className="m-0 mt-1 text-xs text-ink-muted">
                  Download a lightweight <code className="font-mono text-[11px] text-ink">.constela</code> backup with an integrity checksum.
                </p>
              </div>

              <dl className="m-0 mt-3.5 grid grid-cols-4 gap-2 rounded-lg border border-line/70 bg-elevated/40 px-3 py-2.5 text-center max-wide:grid-cols-2">
                <MiniStat label="Missions" value={localStats.tracks} />
                <MiniStat label="Challenges" value={localStats.challenges} />
                <MiniStat label="Quizzes" value={localStats.quizzes} />
                <MiniStat label="Solutions" value={localStats.solutions} />
              </dl>

              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
                {exportFeedback ? (
                  <div role="status" aria-live="polite" className="flex flex-wrap items-center gap-2 rounded-lg border border-success/30 bg-success/10 px-3 py-1.5 text-xs text-success">
                    <CheckIcon className="size-3.5 flex-none" />
                    <span className="font-mono text-[11px]">{exportFeedback.filename}</span>
                    <span className="text-ink-muted">
                      {formatByteSize(exportFeedback.byteSize)}
                      {savingsPercent > 0 && ` (${savingsPercent}% smaller)`}
                    </span>
                  </div>
                ) : (
                  <p className="m-0 text-xs text-ink-faint">
                    {localStats.hasProgress ? 'Stored locally in this browser · no account required' : 'Complete a waypoint or save code to create a backup.'}
                  </p>
                )}
                <button type="button" className={buttonClass('primary', 'small', 'ml-auto')} onClick={() => void handleExport()} disabled={exporting || !localStats.hasProgress}>
                  <DownloadIcon className="size-3.5" />
                  {exporting ? 'Exporting…' : 'Export progress'}
                </button>
              </div>
            </section>

            <section className="rounded-xl border border-line bg-void/50 p-4">
              <h2 className="m-0 text-sm font-semibold text-ink">Import progress</h2>
              <p className="m-0 mt-1 text-xs text-ink-muted">
                Restore a <code className="font-mono text-[11px] text-ink">.constela</code> or plain <code className="font-mono text-[11px] text-ink">.json</code> backup. You will preview everything before applying.
              </p>

              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                className={clsx(
                  'mt-3.5 flex flex-col items-center justify-center gap-2.5 rounded-lg border border-dashed px-4 py-6 text-center transition-colors',
                  dragging ? 'border-accent bg-accent/8' : 'border-line-strong bg-elevated/40',
                )}
              >
                <UploadIcon className="size-5 text-ink-muted" />
                <p className="m-0 text-xs text-ink-muted">{parsing ? 'Reading and verifying backup…' : 'Drop your backup file here or browse from your device'}</p>
                <input ref={fileInputRef} type="file" accept=".constela,.json" className="sr-only" aria-label="Import backup file" onChange={handleFileInput} />
                <button type="button" className={buttonClass('ghost', 'small')} onClick={() => fileInputRef.current?.click()} disabled={parsing}>
                  Choose backup file
                </button>
              </div>
            </section>
          </div>
        )}

        {step === 'preview' && preview && previewSummary && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-void/50 px-3.5 py-2.5">
              <div className="min-w-0">
                <div className="truncate font-mono text-xs font-semibold text-ink">{preview.filename}</div>
                <div className="mt-0.5 text-[11px] text-ink-faint">
                  {formatExportDate(preview.parsed.exportedAt)} · {formatByteSize(preview.parsed.byteSize)}
                  {preview.parsed.compressed && ' · Compressed'}
                </div>
              </div>
              {preview.parsed.checksumVerified ? (
                <span className={SUCCESS_BADGE_CLASS}>
                  <CheckIcon /> Integrity verified
                </span>
              ) : (
                <span className={tagClass('wip')}>No checksum</span>
              )}
            </div>

            <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
              <legend className="mb-1.5 text-xs font-semibold tracking-[0.06em] text-ink-muted uppercase">Import mode</legend>
              <div
                className={clsx(
                  'flex items-start gap-3 rounded-lg border px-3.5 py-3 transition-colors',
                  mode === 'merge' ? 'border-accent bg-accent/8' : 'border-line bg-void/40 hover:border-line-strong',
                )}
              >
                <input
                  id="import-mode-merge"
                  type="radio"
                  name="import-mode"
                  value="merge"
                  checked={mode === 'merge'}
                  aria-describedby="import-mode-merge-desc"
                  onChange={() => setMode('merge')}
                  className="mt-1 accent-accent"
                />
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <label htmlFor="import-mode-merge" className="cursor-pointer text-sm font-semibold text-ink">
                      Merge with current progress
                    </label>
                    <span className={tagClass('new')}>Recommended</span>
                  </div>
                  <p id="import-mode-merge-desc" className="m-0 mt-0.5 text-xs/relaxed text-ink-muted">
                    Keeps your current progress and adds new waypoints. Completed solutions always win over incomplete drafts.
                  </p>
                </div>
              </div>

              <div
                className={clsx(
                  'flex items-start gap-3 rounded-lg border px-3.5 py-3 transition-colors',
                  mode === 'replace' ? 'border-warning bg-warning/8' : 'border-line bg-void/40 hover:border-line-strong',
                )}
              >
                <input
                  id="import-mode-replace"
                  type="radio"
                  name="import-mode"
                  value="replace"
                  checked={mode === 'replace'}
                  aria-describedby="import-mode-replace-desc"
                  onChange={() => setMode('replace')}
                  className="mt-1 accent-warning"
                />
                <div className="flex-1">
                  <label htmlFor="import-mode-replace" className="block cursor-pointer text-sm font-semibold text-ink">
                    Replace all current progress
                  </label>
                  <p id="import-mode-replace-desc" className="m-0 mt-0.5 text-xs/relaxed text-ink-muted">
                    Overwrites everything saved in this browser with the contents of this backup.
                  </p>
                </div>
              </div>
            </fieldset>

            {preview.parsed.ignoredKeys.length > 0 && (
              <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/8 px-3 py-2.5 text-xs/relaxed text-ink-muted">
                <AlertIcon className="mt-0.5 size-3.5 flex-none text-warning" />
                <span>
                  {preview.parsed.ignoredKeys.length} unrecognized {preview.parsed.ignoredKeys.length === 1 ? 'entry' : 'entries'} from another version will be skipped.
                </span>
              </div>
            )}

            <section>
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <h2 className="m-0 text-xs font-semibold tracking-[0.06em] text-ink-muted uppercase">Preview by mission</h2>
                <span className="font-mono text-[11px] text-ink-faint">
                  {previewSummary.tracks.length} {previewSummary.tracks.length === 1 ? 'mission' : 'missions'}
                </span>
              </div>
              {previewSummary.tracks.length === 0 ? (
                <p className="m-0 rounded-lg border border-line bg-void/40 px-3.5 py-3 text-xs text-ink-faint">No recognized mission progress found in this file.</p>
              ) : (
                <TrackDeltaList tracks={previewSummary.tracks} mode={mode} />
              )}
            </section>

            <div className="flex items-center justify-end gap-2 border-t border-line pt-3.5">
              <button type="button" className={buttonClass('ghost', 'small')} onClick={resetDialogState}>
                Back
              </button>
              <button
                type="button"
                className={buttonClass(mode === 'replace' && localStats.hasProgress ? 'warning' : 'primary', 'small')}
                onClick={handleConfirmImport}
              >
                Import progress
              </button>
            </div>
          </div>
        )}

        {step === 'importing' && (
          <div className="flex flex-col gap-4 py-4" role="status" aria-live="polite">
            <div>
              <h2 className="m-0 text-sm font-semibold text-ink">Importing your progress…</h2>
              <p className="m-0 mt-1 text-xs text-ink-muted">Keep this dialog open while your solutions are verified and synced.</p>
            </div>
            <ProgressBar percent={progressPercent} label="Importing progress" large />
            <ol className="m-0 flex list-none flex-col gap-2 p-0">
              {IMPORT_STEPS.map((label, index) => {
                const done = importStage > index;
                const active = importStage === index;
                return (
                  <li
                    key={label}
                    className={clsx(
                      'flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs',
                      done ? 'border-success/30 bg-success/8 text-ink' : active ? 'border-accent/40 bg-accent/8 text-ink' : 'border-line bg-void/40 text-ink-faint',
                    )}
                  >
                    <span className={clsx('grid size-4 place-items-center rounded-full', done ? 'bg-success/20 text-success' : active ? 'bg-accent/20 text-accent' : 'bg-hover text-ink-faint')}>
                      {done ? <CheckIcon className="size-3" /> : <span className="size-1.5 rounded-full bg-current" />}
                    </span>
                    <span>{label}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        )}

        {step === 'done' && appliedSummary && (
          <div className="flex flex-col gap-4">
            <div className="flex items-start gap-3 rounded-xl border border-success/30 bg-success/10 px-4 py-3.5" role="status" aria-live="polite">
              <span className="mt-0.5 grid size-5 flex-none place-items-center rounded-full bg-success/20 text-success">
                <CheckIcon className="size-3.5" />
              </span>
              <div>
                <h2 className="m-0 text-sm font-semibold text-ink">Progress imported</h2>
                <p className="m-0 mt-0.5 text-xs text-ink-muted">
                  {appliedSummary.mode === 'merge'
                    ? `Added ${appliedSummary.totals.challengesAdded} challenges, ${appliedSummary.totals.quizzesAdded} quizzes, and ${appliedSummary.totals.solutionsAdded} new solutions (${appliedSummary.totals.solutionsUpdated} updated).`
                    : `Restored ${appliedSummary.totals.totalChallenges} challenges, ${appliedSummary.totals.totalQuizzes} quizzes, and ${appliedSummary.totals.totalSolutions} saved solutions.`}
                </p>
              </div>
            </div>

            {appliedSummary.ignoredKeys.length > 0 && (
              <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/8 px-3 py-2.5 text-xs/relaxed text-ink-muted">
                <AlertIcon className="mt-0.5 size-3.5 flex-none text-warning" />
                <span>
                  Skipped {appliedSummary.ignoredKeys.length} unrecognized {appliedSummary.ignoredKeys.length === 1 ? 'entry' : 'entries'} not present in this version.
                </span>
              </div>
            )}

            {appliedSummary.tracks.length > 0 && (
              <section>
                <h3 className="m-0 mb-2 text-xs font-semibold tracking-[0.06em] text-ink-muted uppercase">Imported summary by mission</h3>
                <TrackDeltaList tracks={appliedSummary.tracks} mode={appliedSummary.mode} />
              </section>
            )}

            <div className="flex justify-end border-t border-line pt-3.5">
              <button type="button" className={buttonClass('primary', 'small')} onClick={() => dialogRef.current?.close()}>
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col-reverse gap-0.5">
      <dt className="font-mono text-[10px] tracking-[0.08em] text-ink-faint uppercase">{label}</dt>
      <dd className="m-0 text-base font-bold text-ink">{value}</dd>
    </div>
  );
}

function TrackDeltaList({ tracks, mode }: { tracks: TrackImportDelta[]; mode: ImportMode }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0">
      {tracks.map((track) => (
        <li key={track.trackId} className="rounded-lg border border-line bg-void/50 px-3.5 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink">{track.title}</span>
            {mode === 'merge' && !track.changed && <span className="text-[11px] text-ink-faint">Up to date</span>}
          </div>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-ink-muted">
            <span>
              Challenges: <strong className="text-ink">{track.challengesAfter}</strong>
              {mode === 'merge' && track.challengesAdded > 0 && <span className="text-success"> (+{track.challengesAdded})</span>}
            </span>
            <span>
              Quizzes: <strong className="text-ink">{track.quizzesAfter}</strong>
              {mode === 'merge' && track.quizzesAdded > 0 && <span className="text-success"> (+{track.quizzesAdded})</span>}
            </span>
            <span>
              Solutions: <strong className="text-ink">{track.solutionsAfter}</strong>
              {mode === 'merge' && (track.solutionsAdded > 0 || track.solutionsUpdated > 0) && (
                <span className="text-success">
                  {' '}
                  (
                  {[track.solutionsAdded > 0 && `+${track.solutionsAdded}`, track.solutionsUpdated > 0 && `${track.solutionsUpdated} updated`]
                    .filter(Boolean)
                    .join(', ')}
                  )
                </span>
              )}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
