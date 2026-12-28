'use client';

import { useTheme } from 'next-themes';
import { useMemo, useSyncExternalStore, useState } from 'react';
import { Download, Monitor, Moon, Sun } from 'lucide-react';
import { toast } from 'sonner';

import { STORAGE_KEYS, APP_INFO } from '@core/constants';
import { clearCollapsedTreeIds, clearWorkItemFilters } from '@core/domain';
import type { ThemePreference } from '@core/types';
import { AppearanceIcon, EraserIcon, PhoneIcon } from '@/components/icons';
import { useConnection } from '@/components/providers';
import { usePwaInstall } from '@/components/pwa/pwa-install-provider';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ConfigurationForm } from '@/features/config';
import { OfflineSection } from '@/features/offline';
import { QuickRepliesSection } from '@/features/settings/quick-replies-section';
import { SettingsSection } from '@/features/settings/settings-section';
import { TimesheetSection } from '@/features/settings/timesheet-section';
import { useDailyTarget, useWorkDayChoices } from '@/hooks';
import { createLocalStorageAdapter } from '@/lib/adapters';
import { cn } from '@/lib/utils';

const THEME_OPTIONS: {
  value: ThemePreference;
  label: string;
  description: string;
  Icon: typeof Sun;
}[] = [
  {
    value: 'light',
    label: 'Light',
    description: 'Always use the light appearance.',
    Icon: Sun,
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Always use the dark appearance.',
    Icon: Moon,
  },
  {
    value: 'system',
    label: 'System',
    description: 'Match your device preference.',
    Icon: Monitor,
  },
];

function useIsClient(): boolean {
  return useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );
}

export function SettingsView({ onConnectionReset }: { onConnectionReset?: () => void }) {
  const { hydrated, settings, setThemePreference } = useConnection();
  const { theme, setTheme } = useTheme();
  const { capability, isStandalone, requestInstall, openInstallInstructions } =
    usePwaInstall();
  const canInstall = !isStandalone && capability !== 'unsupported';
  const mounted = useIsClient();
  const [clearing, setClearing] = useState(false);
  const [installing, setInstalling] = useState(false);
  const storage = useMemo(() => createLocalStorageAdapter(), []);
  const [, setDailyTarget] = useDailyTarget();
  const [, saveWorkDays] = useWorkDayChoices();

  if (!hydrated) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  const currentTheme =
    (mounted ? (theme as ThemePreference | undefined) : undefined) ??
    settings.theme ??
    'system';

  async function onThemeChange(next: ThemePreference) {
    setTheme(next);
    await setThemePreference(next);
    toast.success(
      next === 'system' ? 'Theme follows your system setting' : `Theme set to ${next}`,
    );
  }

  async function onClearLocalPreferences() {
    setClearing(true);
    try {
      await clearWorkItemFilters(storage);
      await clearCollapsedTreeIds(storage);
      await storage.removeItem(STORAGE_KEYS.FAVORITES);
      await storage.removeItem(STORAGE_KEYS.DASHBOARD_TEAM);
      await storage.removeItem(STORAGE_KEYS.DASHBOARD_MEMBER);
      await storage.removeItem(STORAGE_KEYS.LIKELY_TEAM);
      await storage.removeItem(STORAGE_KEYS.NUDGES_DISMISSED);
      await storage.removeItem(STORAGE_KEYS.STORY_COLORS);
      await storage.removeItem(STORAGE_KEYS.SEEN_ITEMS);
      await storage.removeItem(STORAGE_KEYS.OFFLINE_OFFER);
      setDailyTarget(null);
      saveWorkDays(null);
      toast.success('Local preferences cleared');
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Could not clear local preferences',
      );
    } finally {
      setClearing(false);
    }
  }

  async function onInstallApp() {
    setInstalling(true);
    try {
      const outcome = await requestInstall();
      if (outcome === 'accepted') {
        toast.success('App installed');
      } else if (outcome === 'unavailable') {
        toast.message('Install is not available in this browser right now');
      }
    } finally {
      setInstalling(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 md:gap-5">
      <h1 className="hidden text-title md:block">Settings</h1>

      <ConfigurationForm mode="settings" onResetComplete={onConnectionReset} />

      <TimesheetSection />

      <QuickRepliesSection />

      <OfflineSection />

      <SettingsSection
        icon={AppearanceIcon}
        color="icon-talk"
        title="Appearance"
        labelledBy="settings-appearance"
      >
        {/* One row on phones: a segmented control instead of three tall cards. */}
        <div
          role="radiogroup"
          aria-labelledby="settings-appearance"
          className="flex flex-wrap rounded-bar bg-track p-0.5"
        >
          {THEME_OPTIONS.map(({ value, label, description, Icon }) => {
            const selected = currentTheme === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={selected}
                title={description}
                className={cn(
                  'flex min-h-control flex-auto items-center justify-center gap-2 rounded-full px-2 text-label transition-colors focus-visible:rounded-full',
                  selected && 'bg-card dark:bg-primary dark:text-primary-foreground',
                )}
                onClick={() => void onThemeChange(value)}
              >
                <Icon className="size-4 shrink-0" aria-hidden />
                {label}
              </button>
            );
          })}
        </div>
      </SettingsSection>

      {/* Only when there's something to do: not when installed, or when it can't be. */}
      {canInstall ? (
        <SettingsSection
          icon={PhoneIcon}
          color="icon-work"
          title="Home screen"
          description={`Open ${APP_INFO.shortName} full screen, like any other app.`}
          labelledBy="settings-install"
        >
          {capability === 'native-prompt' ? (
            <Button
              type="button"
              className="w-full sm:w-auto"
              disabled={installing}
              onClick={() => void onInstallApp()}
            >
              <Download className="size-4" aria-hidden />
              {installing ? 'Opening install…' : `Install ${APP_INFO.shortName}`}
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              className="w-full sm:w-auto"
              onClick={openInstallInstructions}
            >
              Show installation steps
            </Button>
          )}
        </SettingsSection>
      ) : null}

      <SettingsSection
        icon={EraserIcon}
        color="icon-watch"
        title="Local data"
        description="Clears what this device remembers: filters, sprint picks, story colours, which changes you have seen, your daily target, working days and days off. Your connection, theme, task templates, quick replies and offline copy stay."
        labelledBy="settings-local-data"
      >
        <Button
          id="clear-local-prefs"
          type="button"
          variant="outline"
          className="h-auto min-h-control w-full py-2 whitespace-normal sm:w-auto"
          disabled={clearing}
          onClick={() => void onClearLocalPreferences()}
        >
          {clearing ? 'Clearing…' : 'Clear local preferences'}
        </Button>
      </SettingsSection>
    </div>
  );
}
