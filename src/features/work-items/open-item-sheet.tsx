'use client';

import dynamic from 'next/dynamic';

import { useOpenItem } from '@/hooks';

/** Loaded on first use: lists should show before the whole task screen arrives. */
const WorkItemDetailSheet = dynamic(
  () =>
    import('@/features/work-items/work-item-detail-sheet').then((mod) => ({
      default: mod.WorkItemDetailSheet,
    })),
  { ssr: false },
);

/** The task screen for the item in the URL. Every list screen renders one. */
export function OpenItemSheet({ project }: { project: string }) {
  const { selectedId, close } = useOpenItem();
  return (
    <WorkItemDetailSheet
      open={selectedId !== null}
      onOpenChange={(open) => {
        if (!open) close();
      }}
      workItemId={selectedId}
      project={project}
    />
  );
}
