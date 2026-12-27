import { toast } from 'sonner';

import { cancelChange } from '@/lib/offline-queue';

/** `id` is empty when a change only took back an earlier one. */
export function toastWaiting(id: string) {
  if (!id) return void toast('Taken back. Nothing to send.');
  toast('Waiting to be sent', {
    description: 'It goes out when there is a connection and the app is open.',
    action: { label: 'Cancel', onClick: () => void cancelChange(id) },
  });
}
