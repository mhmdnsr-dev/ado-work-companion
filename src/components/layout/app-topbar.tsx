'use client';

import Link from 'next/link';
import { Settings } from 'lucide-react';

import { ConnectionSummary } from '@/components/layout/connection-summary';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

/** Desktop only. The page itself carries the title. */
export function AppTopbar() {
  return (
    <header className="sticky top-0 z-header hidden h-14 items-center justify-end gap-3 bg-background/90 px-page backdrop-blur-md md:flex">
      <ConnectionSummary className="hidden lg:flex" />

      <Separator orientation="vertical" className="hidden h-8 lg:block" />

      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" asChild>
          <Link href="/settings" aria-label="Settings">
            <Settings className="size-4" aria-hidden />
          </Link>
        </Button>
        <ThemeToggle />
      </div>
    </header>
  );
}
