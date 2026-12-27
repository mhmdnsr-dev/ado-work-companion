import { toast } from 'sonner';

/**
 * Shows that something is being saved when no button can show it: the tapped one
 * was in a menu or a message that is gone. Say how it ended afterwards.
 */
export async function toastWhile<T>(message: string, work: Promise<T>): Promise<T> {
  const id = toast.loading(message);
  try {
    return await work;
  } finally {
    toast.dismiss(id);
  }
}
