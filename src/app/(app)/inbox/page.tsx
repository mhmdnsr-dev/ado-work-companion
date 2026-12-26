import type { Metadata } from 'next';

import { InboxView } from '@/features/inbox';

export const metadata: Metadata = {
  title: 'Inbox',
  description: 'Work items that mention you or that you follow.',
};

export default function InboxPage() {
  return <InboxView />;
}
