'use client';

import { ConfirmDialog } from '@/components/shared/confirm-dialog';

/** Before changes nobody has sent yet are deleted. */
export function UnsentDialog({
  open,
  count,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  count: number;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Delete what isn’t sent yet?"
      description={`${count} change${count === 1 ? ' is' : 's are'} still waiting to be sent to Azure DevOps.`}
      cancelLabel="Keep"
      confirmLabel="Delete"
      onConfirm={onConfirm}
    />
  );
}
