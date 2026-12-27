import { useEffect, useRef } from 'react';
import { iconButtonClass, tagClass } from '@/shared/ui/classNames';
import { CrossIcon } from '@/shared/ui/icons';
import { CHANGELOG_FEATURES, CHANGELOG_RELEASES } from './changelogData';

interface WhatsNewDialogProps {
  open: boolean;
  onClose(): void;
}

const isOutsideDialog = (event: PointerEvent, dialog: HTMLDialogElement): boolean => {
  const rect = dialog.getBoundingClientRect();
  return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
};

/**
 * Native modal dialog listing platform updates and module-by-module rollouts.
 * Relies on `<dialog>`'s top layer, focus containment, Esc dismissal, and `closedby="any"` (with a pointer-bounds fallback).
 */
export function WhatsNewDialog({ open, onClose }: WhatsNewDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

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

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="whats-new-title"
      onClose={onClose}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="m-auto w-[min(600px,calc(100%-2rem))] max-h-[min(85dvh,760px)] flex-col overflow-hidden rounded-[14px] border border-line-strong bg-panel p-0 text-ink shadow-float backdrop:bg-scrim backdrop:backdrop-blur-[2px] open:flex"
    >
      <header className="flex flex-none items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h1 id="whats-new-title" className="m-0 text-lg font-semibold tracking-[-0.01em]">
            What&apos;s new &amp; changelog
          </h1>
          <p className="m-0 mt-0.5 text-xs text-ink-faint">Platform updates, gradual track releases, and upcoming stages</p>
        </div>
        <button type="button" className={iconButtonClass()} onClick={() => dialogRef.current?.close()} aria-label="Close" title="Close">
          <CrossIcon />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        {CHANGELOG_FEATURES.length > 0 && (
          <section className="mb-5 flex flex-col gap-3 border-b border-line pb-5">
            <h2 className="m-0 text-xs font-semibold tracking-[0.06em] text-ink-muted uppercase">Platform updates</h2>
            {CHANGELOG_FEATURES.map((feature) => (
              <article key={feature.id} className="rounded-xl border border-line bg-void/50 px-4 py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={tagClass(feature.tag)}>{feature.tag}</span>
                    <h3 className="m-0 text-sm font-semibold text-ink">{feature.title}</h3>
                  </div>
                  <span className="font-mono text-[11px] text-ink-faint">{feature.label}</span>
                </div>
                <p className="m-0 mt-2 text-xs/relaxed text-ink-muted">{feature.summary}</p>
                <ul className="m-0 mt-2.5 flex list-disc flex-col gap-1 pl-4 text-xs/relaxed text-ink-muted">
                  {feature.highlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            ))}
          </section>
        )}

        {CHANGELOG_RELEASES.map((release) => (
          <section key={release.id} className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="m-0 text-base font-semibold text-ink">{release.trackTitle}</h2>
                {release.status === 'wip' && <span className={tagClass('wip')}>WIP</span>}
              </div>
              <span className="font-mono text-xs text-ink-faint">{release.progressLabel}</span>
            </div>

            <p className="m-0 text-sm text-ink-muted">{release.headline}</p>

            <div className="rounded-lg border border-warning/30 bg-warning/8 px-3.5 py-3">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.06em] text-warning uppercase">
                <span>Up next</span>
                <span className="font-mono">Stage {release.upNext.moduleNumber}</span>
              </div>
              <div className="mt-1 text-sm font-semibold text-ink">{release.upNext.title}</div>
              <p className="m-0 mt-1 text-xs/relaxed text-ink-muted">{release.upNext.summary}</p>
            </div>

            <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
              {release.modules.map((entry) => (
                <li key={entry.moduleNumber} className="rounded-lg border border-line bg-void/50 px-3.5 py-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-xs font-semibold text-accent">Stage {entry.moduleNumber}</span>
                      <span className="text-sm font-semibold text-ink">{entry.title}</span>
                    </div>
                    <span className="font-mono text-[11px] text-ink-faint">{entry.waypoints} waypoints</span>
                  </div>
                  <p className="m-0 mt-1.5 text-xs/relaxed text-ink-muted">{entry.summary}</p>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </dialog>
  );
}
