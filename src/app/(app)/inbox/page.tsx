import type { Metadata } from 'next';

import { WorkItemsView } from '@/features/work-items';

export const metadata: Metadata = {
  title: 'Inbox',
  description: 'Work items that mention you or that you follow.',
};

export default function InboxPage() {
  return <WorkItemsView view="inbox" />;
}
