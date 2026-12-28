'use client';

import type { ReactNode, RefObject } from 'react';
import { X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/components/ui/sheet';
import { useMediaQuery } from '@/hooks';
import { useDiscardGuard } from '@/hooks/use-discard-guard';
import { from } from '@/lib/screens';

/** One small job on one item: from the bottom on phones, the side on desktop. */
export function ActionSheet({
  title,
  subject,
  onClose,
  unsaved = false,
  initialFocus,
  children,
}: {
  title: string;
  /** The work item's title, so it's clear what is about to change. */
  subject: string;
  onClose: () => void;
  /** Typed text that closing would lose, so closing asks first. */
  unsaved?: boolean;
  /** Focused on opening. `autoFocus` fails here when another sheet is underneath. */
  initialFocus?: RefObject<HTMLElement | null>;
  children: ReactNode;
}) {
  const wide = useMediaQuery(from('md'));
  const { requestClose, question } = useDiscardGuard(unsaved, onClose);
  return (
    <Sheet open onOpenChange={(open) => !open && requestClose()}>
      <SheetContent
        side={wide ? 'right' : 'bottom'}
        showCloseButton={false}
        onOpenAutoFocus={(event) => {
          if (!initialFocus?.current) return;
          event.preventDefault();
          const field = initialFocus.current;
          field.focus();
          // Browsers start before text that is already there.
          if (field instanceof HTMLTextAreaElement)
            field.setSelectionRange(field.value.length, field.value.length);
        }}
        className="mobile-safe-bottom max-h-[94dvh] gap-0 overflow-y-auto bg-card p-0 md:max-h-dvh"
      >
        <div className="sticky top-0 z-raised flex items-start gap-2 bg-card px-panel pt-4 pb-1">
          <div className="min-w-0 flex-1">
            <SheetTitle className="text-heading">{title}</SheetTitle>
            <SheetDescription dir="auto" className="line-clamp-2 break-words">
              {subject}
            </SheetDescription>
          </div>
          <SheetClose asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="-me-2"
              aria-label="Close"
            >
              <X className="size-5" />
            </Button>
          </SheetClose>
        </div>
        <div className="px-panel pt-3 pb-5">{children}</div>
        {question}
      </SheetContent>
    </Sheet>
  );
}
