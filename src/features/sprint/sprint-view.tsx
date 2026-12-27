import { SprintPanel } from '@/features/sprint/sprint-panel';

export function SprintView() {
  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <h1 className="hidden text-title md:block">Sprint</h1>

      <SprintPanel />
    </div>
  );
}
