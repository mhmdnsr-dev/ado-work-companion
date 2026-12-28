'use client';

import { OfflineIcon } from '@/components/icons';
import { useState } from 'react';
import { toast } from 'sonner';

import { OFFLINE_DAYS } from '@core/domain';
import { Switch } from '@/components/ui/switch';
import { UnsentDialog } from '@/features/offline/unsent-dialog';
import { useOfflineQueue } from '@/features/offline/use-offline-queue';
import { SettingsSection } from '@/features/settings/settings-section';
import { setKeepOffline, useKeepOffline } from '@/hooks';
import { forgetQueue } from '@/lib/offline-queue';
import { forgetWork } from '@/lib/offline-work';

export function OfflineSection() {
  const keep = useKeepOffline();
  const { changes } = useOfflineQueue();
  const [confirm, setConfirm] = useState(false);

  async function change(on: boolean) {
    setKeepOffline(on);
    if (on) return void toast.success('Your work is kept on this device');
    await forgetWork();
    await forgetQueue().catch(() => undefined);
    setConfirm(false);
    toast.success('Offline copy deleted');
  }

  return (
    <SettingsSection
      icon={OfflineIcon}
      color="icon-sprint"
      title="Offline"
      labelledBy="settings-offline"
    >
      <label className="flex min-h-control cursor-pointer items-center justify-between gap-4">
        <span className="text-item">Keep my work on this device</span>
        <Switch
          checked={keep}
          onCheckedChange={(on) => {
            if (!on && changes.length > 0) setConfirm(true);
            else void change(on);
          }}
          aria-describedby="settings-offline-help"
        />
      </label>
      <p id="settings-offline-help" className="mt-2 text-meta text-muted-foreground">
        Read your tasks, comments and sprint without a connection, and log time, change
        states or comment. Changes are sent when you’re back and the app is open. The copy
        is deleted after {OFFLINE_DAYS} days, or when you turn this off or reset the
        connection. Your token is never part of it. Check that your company allows it.
      </p>
      <UnsentDialog
        open={confirm}
        count={changes.length}
        onOpenChange={setConfirm}
        onConfirm={() => void change(false)}
      />
    </SettingsSection>
  );
}
