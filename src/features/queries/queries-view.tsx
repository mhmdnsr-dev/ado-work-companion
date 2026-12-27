'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { FileSearch, FolderKanban } from 'lucide-react';

import { adoQueryKeys } from '@core/constants';
import type { QueryHierarchyItem } from '@core/types';
import { useConnection } from '@/components/providers';
import { EmptyState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { QueryLibrary } from '@/features/queries/query-library';
import { QueryResults } from '@/features/queries/query-results';
import { useQueryLibrary } from '@/features/queries/use-query-library';
import { OpenItemSheet } from '@/features/work-items/open-item-sheet';
import { useProjectOptions } from '@/features/work-items/use-project-options';
import { useOpenItem } from '@/hooks';
import { afterClosing, expectPage, oneFurther } from '@/lib/back-stack';
import { cn } from '@/lib/utils';

export function QueriesView() {
  const { settings, hydrated } = useConnection();
  const organization = settings.organization;
  const project = settings.project?.trim() ?? '';

  if (!hydrated) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <QueriesViewContent
      key={`${organization}::${project}`}
      organization={organization}
      project={project}
    />
  );
}

function QueriesViewContent({
  organization,
  project,
}: {
  organization: string;
  project: string;
}) {
  const { typeLookup, stateLookup } = useProjectOptions({
    organization,
    project,
    loadPeople: false,
  });
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const library = useQueryLibrary(organization, project);
  const openItem = useOpenItem();
  const selectedId = searchParams.get('query');

  function selectQuery(query: QueryHierarchyItem) {
    const next = new URLSearchParams(searchParams.toString());
    next.set('query', query.id);
    next.delete('item');
    afterClosing(() => {
      expectPage(pathname, oneFurther());
      router.push(`${pathname}?${next.toString()}`, { scroll: false });
    });
  }

  if (!project) {
    return (
      <EmptyState
        icon={FolderKanban}
        title="Choose a project first"
        description="Saved queries live inside a project. Pick one in Settings."
        action={
          <Button asChild className="touch-target h-11">
            <Link href="/settings">Open Settings</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <h1 className="hidden text-title md:block">Queries</h1>

      {/* Phones show the library or the open query; lg shows both side by side. */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(16rem,22rem)_minmax(0,1fr)] lg:items-start lg:gap-6">
        <QueryLibrary
          library={library}
          selectedId={selectedId}
          onSelect={selectQuery}
          className={cn('flex flex-col gap-3', selectedId && 'hidden lg:flex')}
        />
        <section
          aria-label="Query details"
          className={cn('flex flex-col gap-4', !selectedId && 'hidden lg:flex')}
        >
          {selectedId ? (
            <QueryResults
              key={selectedId}
              organization={organization}
              project={project}
              queryId={selectedId}
              typeLookup={typeLookup}
              stateLookup={stateLookup}
              onOpen={openItem.open}
            />
          ) : (
            <EmptyState
              icon={FileSearch}
              title="Pick a query"
              description="Its results open here. Tap a work item to update it."
            />
          )}
        </section>
      </div>

      <OpenItemSheet
        project={project}
        onChanged={() => {
          void queryClient.invalidateQueries({
            queryKey: adoQueryKeys.queries.run(organization, project, selectedId ?? ''),
          });
        }}
      />
    </div>
  );
}
