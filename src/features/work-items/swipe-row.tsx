'use client';

import {
  useRef,
  useState,
  type ComponentType,
  type PointerEvent,
  type ReactNode,
  type SVGProps,
} from 'react';

import { cn } from '@/lib/utils';

export interface SwipeAction {
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  run: () => void;
}

/** How far a row must travel before letting go does something. */
const TRIGGER = 72;
const MAX_TRAVEL = 132;
/** Phones use the screen edges for going back, so swipes there are left alone. */
const EDGE = 24;

/**
 * A touch shortcut: drag the row sideways to open one of two actions. It only
 * opens them, so a stray swipe never changes anything. Everything here must
 * also be reachable from a button, because swiping is invisible to keyboards,
 * mice, and screen readers.
 */
export function SwipeRow({
  toRight,
  toLeft,
  className,
  children,
}: {
  toRight: SwipeAction;
  toLeft: SwipeAction;
  /** The row's ground, when it isn't a card. */
  className?: string;
  children: ReactNode;
}) {
  const start = useRef<{ x: number; y: number; locked: boolean } | null>(null);
  const swiped = useRef(false);
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const armed = Math.abs(offset) >= TRIGGER;
  const action = offset > 0 ? toRight : toLeft;
  const Icon = action.icon;

  function onPointerDown(event: PointerEvent) {
    swiped.current = false;
    if (
      event.pointerType === 'mouse' ||
      !event.isPrimary ||
      event.clientX < EDGE ||
      event.clientX > window.innerWidth - EDGE
    )
      return;
    start.current = { x: event.clientX, y: event.clientY, locked: false };
  }

  function onPointerMove(event: PointerEvent) {
    const from = start.current;
    if (!from) return;
    const dx = event.clientX - from.x;
    if (!from.locked) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(event.clientY - from.y)) return;
      from.locked = true;
      swiped.current = true;
      setDragging(true);
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    setOffset(Math.max(-MAX_TRAVEL, Math.min(MAX_TRAVEL, dx)));
  }

  function finish(run: boolean) {
    const locked = start.current?.locked;
    start.current = null;
    setDragging(false);
    setOffset(0);
    if (locked && run && armed) action.run();
  }

  return (
    <div className="relative overflow-hidden">
      {offset !== 0 ? (
        <div
          aria-hidden
          className={cn(
            'absolute inset-0 flex items-center gap-2 px-4 text-label transition-colors duration-quick',
            offset < 0 && 'justify-end',
            armed
              ? 'bg-primary text-primary-foreground [--icon-cut:var(--primary)]'
              : 'bg-accent text-accent-foreground [--icon-cut:var(--accent)]',
          )}
        >
          <Icon className="size-6" />
          {action.label}
        </div>
      ) : null}
      <div
        // Vertical drags still scroll the page; the browser then cancels ours.
        className={cn(
          'relative touch-pan-y bg-card',
          !dragging && 'transition-transform duration-moderate ease-standard',
          className,
        )}
        style={offset === 0 ? undefined : { transform: `translateX(${offset}px)` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => finish(true)}
        onPointerCancel={() => finish(false)}
        // Letting go over the row must not also open it.
        onClickCapture={(event) => {
          if (!swiped.current) return;
          swiped.current = false;
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        {children}
      </div>
    </div>
  );
}
