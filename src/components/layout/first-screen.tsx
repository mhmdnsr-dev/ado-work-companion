import { StartFrame } from '@/components/layout/start-frame';
import { SetupPlaceholder } from '@/features/config/setup-step';

/**
 * For pages both new and returning people open. Both versions are in the HTML,
 * and the script in the root layout says which one shows before it is drawn.
 */
export function FirstScreen({ title }: { title: string }) {
  return (
    <>
      <div className="hidden returning:block">
        <StartFrame title={title} />
      </div>
      <div className="returning:hidden">
        <SetupPlaceholder />
      </div>
    </>
  );
}
