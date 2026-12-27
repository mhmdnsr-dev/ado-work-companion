'use client';

import { useState } from 'react';

import { AppShell } from '@/components/layout/app-shell';
import { FirstScreen } from '@/components/layout/first-screen';
import { useConnection } from '@/components/providers';
import { ConfigurationForm, SetupPage } from '@/features/config';
import { SettingsView } from '@/features/settings/settings-view';

export function SettingsRoute() {
  const { hydrated, isConfigured } = useConnection();

  if (!hydrated) return <FirstScreen title="Settings" />;

  return <HydratedSettingsRoute initiallyConfigured={isConfigured} />;
}

function HydratedSettingsRoute({
  initiallyConfigured,
}: {
  initiallyConfigured: boolean;
}) {
  const { isConfigured } = useConnection();
  const [focusedSetup, setFocusedSetup] = useState(!initiallyConfigured);

  // Also when the server says the token is gone: stay until setup is finished.
  if (!isConfigured && !focusedSetup) setFocusedSetup(true);

  if (!isConfigured || focusedSetup)
    return (
      <SetupPage>
        <ConfigurationForm mode="setup" />
      </SetupPage>
    );

  return (
    <AppShell>
      <SettingsView onConnectionReset={() => setFocusedSetup(true)} />
    </AppShell>
  );
}
