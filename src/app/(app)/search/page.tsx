import type { Metadata } from 'next';

import { SearchView } from '@/features/search';

export const metadata: Metadata = {
  title: 'Search',
  description: 'Find any work item in the project by title, ID, or filter.',
};

export default function SearchPage() {
  return <SearchView />;
}
