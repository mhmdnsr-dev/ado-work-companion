'use client';

import { useState, type ReactNode } from 'react';

import { AccountMenu } from '@/components/layout/account-menu';
import { AppTopbar } from '@/components/layout/app-topbar';
import { MobileBottomNav } from '@/components/layout/mobile-bottom-nav';
import { MobileAppBar } from '@/components/layout/mobile-app-bar';
import { MobileMenuSheet } from '@/components/layout/mobile-menu-sheet';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { useNewMentions } from '@/features/inbox/use-inbox';
import { OfflineLine, QueueSender, WorkKeeper } from '@/features/offline';
import { TimerLine } from '@/features/timer/timer-line';
import { CreateItemProvider } from '@/features/work-items/create-item-provider';
import { AppFooter } from '@/components/shared/app-footer';

export function AppShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const newMentions = useNewMentions();

  return (
    <CreateItemProvider>
      <WorkKeeper />
      <QueueSender />
      <div className="flex min-h-dvh w-full overflow-x-clip bg-background">
        <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
          <MobileAppBar onOpenMenu={() => setMenuOpen(true)} />
          <AppTopbar newMentions={newMentions}>
            <ThemeToggle />
            <AccountMenu />
          </AppTopbar>

          <main id="main-content" tabIndex={-1} className="flex min-h-0 flex-1 flex-col">
            <div className="mx-auto w-full max-w-7xl flex-1 px-page pt-1 pb-28 md:py-6 md:pb-6">
              <OfflineLine queue className="mb-3" />
              <TimerLine className="mb-3" />
              {children}
            </div>
            {/* The room is for the bar of selected items. Phones have it for the tab bar. */}
            <div className="hidden md:block [body:has([data-selection-bar])_&]:pb-24">
              <AppFooter />
            </div>
          </main>
        </div>

        <MobileBottomNav newMentions={newMentions} />
        <MobileMenuSheet open={menuOpen} onOpenChange={setMenuOpen} />
      </div>
    </CreateItemProvider>
  );
}
