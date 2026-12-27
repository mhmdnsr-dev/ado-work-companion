'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
import { fieldString, storyIdOf } from '@core/domain';
import type { WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import { fetchWorkItemsByIds } from '@/features/work-items/fetch-work-items';
import { useStoryColors } from '@/hooks';

/**
 * The User Stories of a list of items, with their colours. Loaded after the
 * list, so it never waits for them or fails with them.
 */
export function useStories(items: readonly WorkItem[], project: string) {
  const { api, settings } = useConnection();
  const known = new Map(items.map((item) => [item.id, item]));
  const ids = [...new Set(items.map(storyIdOf).filter((id): id is number => id != null))];
  const missing = ids.filter((id) => !known.has(id)).sort((a, b) => a - b);

  const query = useQuery({
    queryKey: adoQueryKeys.workItems.list(settings.organization, project, {
      view: 'stories',
      ids: missing.join(','),
    }),
    enabled: Boolean(api && missing.length > 0),
    placeholderData: keepPreviousData,
    queryFn: async ({ signal }) => {
      if (!api) throw new Error('Connection is not ready.');
      return fetchWorkItemsByIds(api, project, missing, signal);
    },
  });

  const loaded = new Map(
    [...(query.data ?? []), ...items].map((item) => [item.id, item]),
  );
  const stories = new Map(
    ids.flatMap((id) => {
      const story = loaded.get(id);
      return story ? [[id, story] as const] : [];
    }),
  );
  const colors = useStoryColors([...stories.keys()]);

  return {
    /** Only the first load, when nothing is known yet. */
    loading: query.isLoading,
    stories,
    colors,
    /** The story's name and colour for a task's row. Null for a story itself. */
    storyLine(item: WorkItem) {
      const id = storyIdOf(item);
      const story = id == null || id === item.id ? undefined : stories.get(id);
      return story
        ? {
            title: fieldString(story, 'System.Title') || 'Untitled',
            color: colors.get(id!),
          }
        : null;
    },
  };
}
