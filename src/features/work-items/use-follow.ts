'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { adoQueryKeys } from '@core/constants';
import { findFollow, followFilter } from '@core/domain';
import { AdoClientError, type NotificationSubscription } from '@core/types';
import { useConnection } from '@/components/providers';
import { toastWhile } from '@/lib/toast-while';

/** Whether I follow an item in Azure DevOps, and a way to change it. */
export function useFollow(id: number) {
  const { api, settings } = useConnection();
  const queryClient = useQueryClient();
  const project = settings.project?.trim() ?? '';
  const queryKey = adoQueryKeys.follows(settings.organization);

  const query = useQuery({
    queryKey,
    enabled: Boolean(api),
    staleTime: 5 * 60_000,
    // Without the permission it only fails again. Tapping the button explains.
    retry: false,
    queryFn: async ({ signal }) => {
      if (!api) throw new Error('Connection is not ready.');
      return (await api.listSubscriptions({ signal })).data;
    },
  });

  const save = useMutation({
    mutationFn: async (on: boolean) => {
      if (!api) throw new Error('Connection is not ready.');
      // Read again first: it may have changed on the website.
      const before = (await api.listSubscriptions()).data;
      const current = findFollow(before, id);
      let after: NotificationSubscription[] = before;
      if (on && !current) {
        const created = (await api.followWorkItem({ id })).data;
        // The answer's own filter can't be relied on to name the item.
        after = [...before, { id: created.id, filter: followFilter(id) }];
      }
      if (!on && current) {
        await api.deleteSubscription({ id: current.id });
        after = before.filter((other) => other.id !== current.id);
      }
      return after;
    },
    onSuccess: (after, on) => {
      queryClient.setQueryData(queryKey, after);
      // The Following tab lists what I follow.
      void queryClient.invalidateQueries({
        queryKey: adoQueryKeys.workItems.list(settings.organization, project, {
          view: 'inbox',
          kind: 'following',
        }),
      });
      toast.success(on ? `Following #${id}` : `Stopped following #${id}`, {
        description: on
          ? 'Azure DevOps emails you when someone else changes it.'
          : undefined,
        action: { label: 'Undo', onClick: () => followFromMenu(!on) },
      });
    },
    onError: (error, on) => {
      const refused =
        error instanceof AdoClientError &&
        (error.statusCode === 401 || error.statusCode === 403);
      toast.error(on ? 'Could not follow it' : 'Could not stop following it', {
        description: refused
          ? 'Your token needs the Notifications permission, read and write. Add it in Azure DevOps, under Personal access tokens.'
          : error.message,
      });
    },
  });

  function followFromMenu(on: boolean) {
    toastWhile(on ? `Following #${id}…` : `Stopping #${id}…`, save.mutateAsync(on)).catch(
      () => undefined,
    ); // `onError` has said why.
  }

  return {
    /** Undefined while loading. False when it can't be read: tapping explains why. */
    following: query.data
      ? findFollow(query.data, id) !== undefined
      : query.isError
        ? false
        : undefined,
    saving: save.isPending,
    setFollowing: save.mutate,
    /** The same, for a menu that closes: a message shows it's being saved. */
    followFromMenu,
  };
}
