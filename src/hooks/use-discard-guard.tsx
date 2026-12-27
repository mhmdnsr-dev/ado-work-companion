'use client';

import { useState } from 'react';

import { ConfirmDialog } from '@/components/shared/confirm-dialog';

/** Asks before closing drops typed text, however it is closed. */
export function useDiscardGuard(unsaved: boolean, onClose: () => void) {
  const [asking, setAsking] = useState(false);
  return {
    requestClose: () => (unsaved ? setAsking(true) : onClose()),
    question: (
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title="Discard your changes?"
        description="What you typed here is not saved."
        cancelLabel="Keep editing"
        confirmLabel="Discard"
        onConfirm={() => {
          setAsking(false);
          onClose();
        }}
      />
    ),
  };
}
