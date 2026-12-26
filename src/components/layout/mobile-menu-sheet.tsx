'use client';

import Link from 'next/link';
import { Download, Smartphone } from 'lucide-react';
import { createElement } from 'react';

import { APP_INFO, MENU_ITEMS } from '@core/constants';
import { getNavIcon } from '@/components/layout/nav-icons';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { useConnection } from '@/components/providers';
import { usePwaInstall } from '@/components/pwa/pwa-install-provider';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useCurrentUser } from '@/hooks';
import { cn } from '@/lib/utils';

const ROW = 'h-14 w-full justify-start gap-3 rounded-lg px-3 text-base';

/** Everything that isn't daily work, behind the profile button. */
export function MobileMenuSheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { settings, health } = useConnection();
  const { currentUserName } = useCurrentUser();
  const { capability, isStandalone, requestInstall, openInstallInstructions } =
    usePwaInstall();
  const canShowInstall = !isStandalone && capability !== 'unsupported';
  const connectionFailed = health.status === 'failed';

  function close() {
    onOpenChange(false);
  }

  function handleInstall() {
    if (capability === 'native-prompt') void requestInstall();
    else openInstallInstructions();
    close();
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="mobile-safe-bottom max-h-[85dvh] gap-0 p-0 md:hidden"
      >
        <SheetHeader className="px-6 pe-14 pt-5 pb-3 text-left">
          <SheetTitle className="text-xl leading-7 font-bold break-words">
            {currentUserName || 'Menu'}
          </SheetTitle>
          <SheetDescription className="break-words">
            {settings.project?.trim() || 'No project'} in {settings.organization}
          </SheetDescription>
          {connectionFailed ? (
            <p className="text-sm font-semibold text-destructive">
              Connection problem. Check it in Settings.
            </p>
          ) : null}
        </SheetHeader>
        <nav aria-label="Menu" className="grid gap-1 overflow-y-auto px-3 pb-4">
          {MENU_ITEMS.map((item) => (
            <Button key={item.id} variant="ghost" className={ROW} asChild>
              <Link href={item.href} onClick={close}>
                {createElement(getNavIcon(item.icon), {
                  className: 'size-5 text-action',
                  'aria-hidden': true,
                })}
                {item.label}
              </Link>
            </Button>
          ))}
          {canShowInstall ? (
            <Button variant="ghost" className={ROW} onClick={handleInstall}>
              {capability === 'native-prompt' ? (
                <Download className="size-5 text-action" aria-hidden />
              ) : (
                <Smartphone className="size-5 text-action" aria-hidden />
              )}
              Install {APP_INFO.shortName}
            </Button>
          ) : null}
          <div className={cn(ROW, 'flex items-center justify-between font-semibold')}>
            Appearance
            <ThemeToggle />
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
