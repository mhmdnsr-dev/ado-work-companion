'use client';

import { APP_INFO, MENU_ITEMS, TAB_ITEMS } from '@core/constants';
import { BrandMark } from '@/components/brand';
import { NavLink } from '@/components/layout/nav-link';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

interface AppSidebarProps {
  className?: string;
  onNavigate?: () => void;
  newMentions?: number;
}

export function AppSidebar({ className, onNavigate, newMentions = 0 }: AppSidebarProps) {
  return (
    <aside
      className={cn(
        'flex h-full w-64 flex-col bg-sidebar text-sidebar-foreground',
        className,
      )}
      aria-label="Primary"
    >
      <div className="flex h-18 shrink-0 items-center gap-2 px-4">
        <BrandMark size={32} />
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-white">{APP_INFO.shortName}</p>
          <p className="truncate text-xs">Work Companion</p>
        </div>
      </div>

      <ScrollArea className="flex-1 px-2 py-3">
        <nav className="flex flex-col gap-1" aria-label="Main">
          {TAB_ITEMS.map((item) => (
            <NavLink
              key={item.id}
              item={item}
              onNavigate={onNavigate}
              count={item.id === 'inbox' ? newMentions : 0}
            />
          ))}
          <Separator className="my-3 bg-sidebar-border" />
          {MENU_ITEMS.map((item) => (
            <NavLink key={item.id} item={item} onNavigate={onNavigate} />
          ))}
        </nav>
      </ScrollArea>
    </aside>
  );
}
