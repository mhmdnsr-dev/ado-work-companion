import type { Metadata } from 'next';

import { SprintView } from '@/features/sprint';

export const metadata: Metadata = {
  title: 'Sprint',
  description: 'The sprint board, and its progress: remaining work and burndown.',
};

export default function SprintPage() {
  return <SprintView />;
}
