import type { ComponentType, SVGProps } from 'react';

import type { NavItem } from '@core/constants';
import {
  HelpIcon,
  InboxIcon,
  QueriesIcon,
  SearchIcon,
  SettingsIcon,
  SprintIcon,
  WorkIcon,
} from '@/components/icons';

/** Each page's icon, and the colour of its job. Bars that are dark leave the colour out. */
export const NAV_ICONS = {
  Work: { Icon: WorkIcon, color: 'icon-work' },
  Inbox: { Icon: InboxIcon, color: 'icon-inbox' },
  Search: { Icon: SearchIcon, color: 'icon-work' },
  Sprint: { Icon: SprintIcon, color: 'icon-sprint' },
  Queries: { Icon: QueriesIcon, color: 'icon-talk' },
  Settings: { Icon: SettingsIcon, color: 'icon-talk' },
  Help: { Icon: HelpIcon, color: 'icon-talk' },
} as const satisfies Record<
  NavItem['icon'],
  { Icon: ComponentType<SVGProps<SVGSVGElement>>; color: string }
>;
