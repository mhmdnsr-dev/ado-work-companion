import type { Metadata } from 'next';

import { WorkItemsView } from '@/features/work-items';

export const metadata: Metadata = {
  title: 'Search',
  description: 'Find any work item in the project by title, ID, or filter.',
};

export default function SearchPage() {
  return <WorkItemsView view="search" />;
}
