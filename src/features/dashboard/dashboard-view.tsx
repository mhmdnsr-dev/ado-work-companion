'use client';

import dynamic from 'next/dynamic';

import { Skeleton } from '@/components/ui/skeleton';

const SprintBurndownPanel = dynamic(
  () =>
    import('@/features/dashboard/sprint-burndown-panel').then((mod) => ({
      default: mod.SprintBurndownPanel,
    })),
  {
    loading: () => <Skeleton className="h-72 w-full rounded-xl" />,
    ssr: false,
  },
);

export function DashboardView() {
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <h1 className="hidden text-3xl font-extrabold md:block">Sprint</h1>

      <SprintBurndownPanel />
    </div>
  );
}
