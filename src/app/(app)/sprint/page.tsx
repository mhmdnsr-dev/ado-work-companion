import type { Metadata } from 'next';

import { DashboardView } from '@/features/dashboard';

export const metadata: Metadata = {
  title: 'Sprint',
  description: 'Sprint progress: remaining work, burndown, and open items.',
};

export default function SprintPage() {
  return <DashboardView />;
}
