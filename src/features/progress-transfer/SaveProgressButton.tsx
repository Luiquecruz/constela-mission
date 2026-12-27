import { useCallback, useState } from 'react';
import { iconButtonClass } from '@/shared/ui/classNames';
import { SaveIcon } from '@/shared/ui/icons';
import { ProgressTransferDialog } from './ProgressTransferDialog';

interface SaveProgressButtonProps {
  className?: string;
}

/**
 * Floppy-disk trigger button that opens the export/import progress modal.
 */
export function SaveProgressButton({ className }: SaveProgressButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button
        type="button"
        className={iconButtonClass(false, className)}
        onClick={() => setOpen(true)}
        aria-label="Save or restore progress"
        title="Save progress"
      >
        <SaveIcon />
      </button>
      <ProgressTransferDialog open={open} onClose={close} />
    </>
  );
}
