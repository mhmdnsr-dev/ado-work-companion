import type { Metadata } from 'next';

import { WorkItemsView } from '@/features/work-items';

export const metadata: Metadata = {
  title: 'My Work',
  description: 'Your open tasks: update state, log hours, and comment.',
};

export default function MyWorkPage() {
  return <WorkItemsView view="my-work" />;
}
