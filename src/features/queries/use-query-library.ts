'use client';

import { useCallback, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { adoQueryKeys } from '@core/constants';
import type { QueryHierarchyItem } from '@core/types';
import { useConnection } from '@/components/providers';

function applyFolderChildren(
  nodes: QueryHierarchyItem[],
  folderChildren: Record<string, QueryHierarchyItem[]>,
): QueryHierarchyItem[] {
  return nodes.map((node) => {
    const loaded = folderChildren[node.id];
    const baseChildren = loaded ?? node.children;
    const children = baseChildren
      ? applyFolderChildren(baseChildren, folderChildren)
      : undefined;
    return children ? { ...node, children, hasChildren: true } : node;
  });
}

/** The project's saved query folders. Deeper folders load when they are opened. */
export function useQueryLibrary(organization: string, project: string) {
  const { api } = useConnection();
  const queryClient = useQueryClient();
  const [expandedIds, setExpandedIds] = useState<Set<string> | null>(null);
  const [folderChildren, setFolderChildren] = useState<
    Record<string, QueryHierarchyItem[]>
  >({});
  const [loadingFolderId, setLoadingFolderId] = useState<string | null>(null);

  const listQuery = useQuery({
    queryKey: adoQueryKeys.queries.list(organization, project),
    enabled: Boolean(api && project),
    queryFn: async ({ signal }) => {
      if (!api) throw new Error('Connection is not ready.');
      return api.listQueries({
        depth: 2,
        expand: 'None',
        project,
        signal,
      });
    },
  });

  const baseRoots = useMemo(() => listQuery.data?.data ?? [], [listQuery.data?.data]);

  const roots = useMemo(
    () => applyFolderChildren(baseRoots, folderChildren),
    [baseRoots, folderChildren],
  );

  const resolvedExpanded = useMemo(() => {
    if (expandedIds) return expandedIds;
    return new Set(baseRoots.map((root) => root.id));
  }, [expandedIds, baseRoots]);

  const toggleExpanded = useCallback(
    (id: string) => {
      setExpandedIds((prev) => {
        const current = prev ?? new Set(baseRoots.map((root) => root.id));
        const next = new Set(current);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    },
    [baseRoots],
  );

  const loadFolderChildren = useCallback(
    async (folder: QueryHierarchyItem) => {
      if (!api || !project) return;
      if (folder.children?.length) return;
      if (!folder.hasChildren) return;

      setLoadingFolderId(folder.id);
      try {
        const result = await api.getQuery({
          idOrPath: folder.id,
          depth: 1,
          expand: 'None',
          project,
        });
        const children = result.data.children ?? [];
        setFolderChildren((prev) =>
          prev[folder.id] ? prev : { ...prev, [folder.id]: children },
        );
      } finally {
        setLoadingFolderId(null);
      }
    },
    [api, project],
  );

  async function onExpandFolder(folder: QueryHierarchyItem) {
    const willExpand = !resolvedExpanded.has(folder.id);
    toggleExpanded(folder.id);
    if (willExpand) {
      await loadFolderChildren(folder);
    }
  }

  function refresh() {
    setFolderChildren({});
    setExpandedIds(null);
    void listQuery.refetch();
    void queryClient.invalidateQueries({ queryKey: adoQueryKeys.queries.all });
  }

  return {
    listQuery,
    roots,
    expandedIds: resolvedExpanded,
    loadingFolderId,
    expandFolder: onExpandFolder,
    refresh,
  };
}

export type QueryLibrary = ReturnType<typeof useQueryLibrary>;
