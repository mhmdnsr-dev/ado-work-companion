import type { ComponentType, SVGProps } from 'react';
import { BookOpen, FolderSearch, Settings } from 'lucide-react';

import type { NavItem } from '@core/constants';
import { InboxIcon, SearchIcon, SprintIcon, WorkIcon } from '@/components/icons';

const NAV_ICON_MAP = {
  Work: WorkIcon,
  Inbox: InboxIcon,
  Search: SearchIcon,
  Sprint: SprintIcon,
  Queries: FolderSearch,
  Settings,
  Help: BookOpen,
} as const satisfies Record<NavItem['icon'], ComponentType<SVGProps<SVGSVGElement>>>;

export function getNavIcon(
  name: NavItem['icon'],
): ComponentType<SVGProps<SVGSVGElement>> {
  return NAV_ICON_MAP[name];
}
