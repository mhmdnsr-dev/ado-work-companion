import { useRef } from 'react';

import { cn } from '@/lib/utils';

/** Half hours up to a working day. Longer logs are typed. */
export const SLIDER_MAX = 8;
const SLIDER_STEP = 0.5;

/** Drag to choose hours. Taller ticks are whole hours. A swipe up or down from it changes nothing. */
export function HoursSlider({
  hours,
  onChange,
}: {
  hours: number;
  onChange: (hours: number) => void;
}) {
  /**
   * Browsers move the thumb on touch, before they know the finger is scrolling.
   * Without putting the hours back, scrolling past would leave wrong ones to log.
   */
  const touch = useRef<{ x: number; y: number; hours: number } | null>(null);
  function putBack() {
    if (touch.current) onChange(touch.current.hours);
    touch.current = null;
  }

  return (
    <div className="relative">
      {/* Starts and ends at the middle of the thumb, so each tick is a stop. */}
      <div
        aria-hidden
        className="absolute inset-x-[13px] inset-y-0 flex items-center justify-between"
      >
        {Array.from({ length: SLIDER_MAX / SLIDER_STEP }, (_, index) => (
          <span
            key={index}
            className={cn('w-0.5 bg-current', index % 2 ? 'h-5' : 'h-2.5')}
          />
        ))}
      </div>
      <input
        type="range"
        aria-label="Choose hours"
        aria-valuetext={`${hours} hour${hours === 1 ? '' : 's'}`}
        min={SLIDER_STEP}
        max={SLIDER_MAX}
        step={SLIDER_STEP}
        value={Math.min(SLIDER_MAX, Math.max(SLIDER_STEP, hours))}
        onChange={(event) => onChange(Number(event.target.value))}
        onPointerDown={(event) => {
          touch.current =
            event.pointerType === 'mouse'
              ? null
              : { x: event.clientX, y: event.clientY, hours };
        }}
        onPointerCancel={putBack}
        onPointerUp={(event) => {
          const from = touch.current;
          if (!from) return;
          const down = Math.abs(event.clientY - from.y);
          if (down > 24 && down > Math.abs(event.clientX - from.x)) putBack();
          touch.current = null;
        }}
        className="hours-slider focus-visible:rounded-md"
      />
    </div>
  );
}
