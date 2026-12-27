'use client';

import { CloudOff } from 'lucide-react';
import { toast } from 'sonner';

import { OFFLINE_DAYS } from '@core/domain';
import { Switch } from '@/components/ui/switch';
import { SettingsSection } from '@/features/settings/settings-section';
import { setKeepOffline, useKeepOffline } from '@/hooks';
import { forgetWork } from '@/lib/offline-work';

export function OfflineSection() {
  const keep = useKeepOffline();

  async function change(on: boolean) {
    setKeepOffline(on);
    if (on) return void toast.success('Your work is kept on this device');
    await forgetWork();
    toast.success('Offline copy deleted');
  }

  return (
    <SettingsSection icon={CloudOff} title="Offline" labelledBy="settings-offline">
      <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4">
        <span className="text-item">Keep my work on this device</span>
        <Switch
          checked={keep}
          onCheckedChange={(on) => void change(on)}
          aria-describedby="settings-offline-help"
        />
      </label>
      <p id="settings-offline-help" className="mt-2 text-meta text-muted-foreground">
        Your tasks, comments and sprint, to read without a connection. Deleted after{' '}
        {OFFLINE_DAYS} days, or when you turn this off or reset the connection. Your token
        is never part of it. Check that your company allows it.
      </p>
    </SettingsSection>
  );
}
