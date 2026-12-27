import { useState } from 'react';
import { Loader2, PlugZap, RotateCcw, Save } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { UnsentDialog } from '@/features/offline/unsent-dialog';
import { useOfflineQueue } from '@/features/offline/use-offline-queue';
import type { ConnectionForm } from '@/features/config/use-connection-form';

/** Settings: check it, save it, or forget it. */
export function ConnectionActions({
  connection,
  formId,
}: {
  connection: ConnectionForm;
  formId: string;
}) {
  const { testing, saving, canCallApi, onTestConnection } = connection;
  return (
    <div className="flex flex-col gap-2">
      <div className="grid w-full grid-cols-2 gap-2">
        <Button
          type="button"
          variant="outline"
          className="h-11"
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
        <Button type="submit" form={formId} className="h-11" disabled={saving}>
          {saving ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          Save
        </Button>
      </div>
      <ResetButton connection={connection} />
    </div>
  );
}

/** Rare and destructive, so it's quiet. */
export function ResetButton({ connection }: { connection: ConnectionForm }) {
  const { changes } = useOfflineQueue();
  const [confirm, setConfirm] = useState(false);
  const [resetting, setResetting] = useState(false);
  async function reset() {
    setResetting(true);
    await connection.onReset().finally(() => setResetting(false));
  }
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        className="h-11 w-full gap-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
        disabled={resetting}
        onClick={() => {
          if (changes.length > 0) setConfirm(true);
          else void reset();
        }}
      >
        {resetting ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <RotateCcw className="size-4" />
        )}
        Reset
      </Button>
      <UnsentDialog
        open={confirm}
        count={changes.length}
        onOpenChange={setConfirm}
        onConfirm={() => {
          setConfirm(false);
          void reset();
        }}
      />
    </>
  );
}
