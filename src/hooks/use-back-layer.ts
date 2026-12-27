'use client';

import { useEffectEvent, useLayoutEffect, useState } from 'react';

import { addLayer } from '@/lib/back-stack';

/** While `open`, Back calls `onBack` instead of leaving the page. */
export function useBackLayer(open: boolean, onBack: () => void) {
  const close = useEffectEvent(onBack);
  useLayoutEffect(() => {
    if (!open) return;
    return addLayer({ close: () => close() });
  }, [open]);
}

/** For the `ui` primitives: Back closes them, whoever keeps their open state. */
export function useBackCloses({
  open,
  defaultOpen = false,
  onOpenChange,
  enabled = true,
}: {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  enabled?: boolean;
}) {
  const [inner, setInner] = useState(defaultOpen);
  const isOpen = open ?? inner;
  function change(next: boolean) {
    setInner(next);
    onOpenChange?.(next);
  }
  useBackLayer(enabled && isOpen, () => change(false));
  return { open: isOpen, onOpenChange: change };
}
