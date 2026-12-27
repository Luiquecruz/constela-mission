import { useCallback, useState } from 'react';
import { iconButtonClass } from '@/shared/ui/classNames';
import { QuestionIcon } from '@/shared/ui/icons';
import { WhatsNewDialog } from './WhatsNewDialog';

interface WhatsNewButtonProps {
  className?: string;
}

/**
 * Help / What's New trigger button that opens the changelog modal.
 */
export function WhatsNewButton({ className }: WhatsNewButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button type="button" className={iconButtonClass(false, className)} onClick={() => setOpen(true)} aria-label="What's new and changelog" title="What's new">
        <QuestionIcon />
      </button>
      <WhatsNewDialog open={open} onClose={close} />
    </>
  );
}
