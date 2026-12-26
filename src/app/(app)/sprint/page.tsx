import type { Metadata } from 'next';

import { SprintView } from '@/features/sprint';

export const metadata: Metadata = {
  title: 'Sprint',
  description: 'Sprint progress: remaining work, burndown, and open items.',
};

export default function SprintPage() {
  return <SprintView />;
}
