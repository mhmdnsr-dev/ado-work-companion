import type { Metadata } from 'next';

import { MyWorkView } from '@/features/my-work';

export const metadata: Metadata = {
  title: 'My Work',
  description: 'Your open tasks: update state, log hours, and comment.',
};

export default function MyWorkPage() {
  return <MyWorkView />;
}
