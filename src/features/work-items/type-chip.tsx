import type { CSSProperties } from 'react';

import type { WorkItemTypeLookup } from '@core/domain';
import { workItemTypeVisual } from '@/features/work-items/work-item-visuals';
import { cn } from '@/lib/utils';

/** The item type as a round icon. Decorative: the type is in the row's name. */
export function TypeChip({
  type,
  typeLookup,
  small = false,
}: {
  type: string;
  typeLookup?: WorkItemTypeLookup;
  small?: boolean;
}) {
  const visual = workItemTypeVisual(type, typeLookup?.get(type.trim().toLowerCase()));
  const Icon = visual.icon;
  return (
    <span
      aria-hidden
      className={cn(
        'grid shrink-0 place-items-center rounded-full',
        small ? 'size-7' : 'size-10',
        visual.chipClassName ?? 'bg-accent text-action [--icon-cut:var(--accent)]',
      )}
    >
      <Icon
        className={cn(
          small ? 'size-4' : 'size-5',
          visual.customColor && 'wit-custom-glyph',
        )}
        style={
          visual.customColor
            ? ({ '--wit-custom': visual.customColor } as CSSProperties)
            : undefined
        }
      />
    </span>
  );
}
