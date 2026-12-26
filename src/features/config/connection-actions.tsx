'use client';

import { Loader2, PlugZap, RotateCcw, Save } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import type { ConnectionForm } from '@/features/config/use-connection-form';

export function ConnectionActions({
  connection,
  formId,
  isSettings,
}: {
  connection: ConnectionForm;
  formId: string;
  isSettings: boolean;
}) {
  const router = useRouter();
  const {
    testing,
    saving,
    canCallApi,
    isConfigured,
    hasServerPat,
    onTestConnection,
    onReset,
  } = connection;

  function onContinue() {
    if (!isConfigured && !canCallApi) {
      toast.error('Save your organization and access token before continuing');
      return;
    }
    router.push('/my-work');
  }

  return (
    <div className="mt-5 flex flex-col gap-2">
      <div className="grid w-full grid-cols-2 gap-2">
        <Button
          type="button"
          variant="outline"
          className="touch-target h-11"
          aria-label="Test connection"
          onClick={() => void onTestConnection()}
          disabled={testing || !canCallApi}
        >
          {testing ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <PlugZap className="size-4" />
          )}
          Test
        </Button>
        <Button
          type="submit"
          form={formId}
          className="touch-target h-11"
          disabled={saving}
        >
          {saving ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          Save
        </Button>
      </div>

      {!isSettings ? (
        <Button
          type="button"
          variant="default"
          className="touch-target h-11 w-full"
          onClick={onContinue}
          disabled={!isConfigured && !canCallApi}
        >
          Continue to My Work
        </Button>
      ) : null}

      {/* Rare and destructive, so it's quiet, and only there when there's something to clear. */}
      {hasServerPat || isConfigured ? (
        <Button
          type="button"
          variant="ghost"
          className="touch-target h-11 w-full gap-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={() => void onReset()}
        >
          <RotateCcw className="size-4" />
          Reset
        </Button>
      ) : null}
    </div>
  );
}
