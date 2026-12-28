import type { ReactNode, SVGProps } from 'react';

/**
 * The app's own solid icons (DESIGN.md › Icons): a rounded shape with one
 * detail. Give an icon the colour of its job with `icon-work`, `icon-talk`,
 * `icon-time`, `icon-sprint`, `icon-watch` or `icon-inbox`. Without one it takes
 * the text colour, and its detail is cut out in `--icon-cut`, so set that to
 * the colour behind the icon when it isn't a card.
 */
function icon(shape: ReactNode, detail?: ReactNode, second?: ReactNode) {
  return function Icon(props: SVGProps<SVGSVGElement>) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        {...props}
      >
        <g fill="currentColor" stroke="none">
          {shape}
        </g>
        {detail ? <g stroke="var(--icon-cut, var(--card))">{detail}</g> : null}
        {second}
      </svg>
    );
  };
}

export const WorkIcon = icon(
  <rect x="3.5" y="3.5" width="17" height="17" rx="5" />,
  <path d="M7.8 12.3l3 3 5.6-6" />,
);

/** A clipboard, so a task never looks like a tick box. */
export const TaskIcon = icon(
  <>
    <rect x="5" y="4" width="14" height="17" rx="3" />
    <rect x="8.5" y="2.3" width="7" height="4" rx="1.6" />
  </>,
  <path d="M8.8 11.5h6.4M8.8 15.5h4" />,
);

export const InboxIcon = icon(
  <path d="M7 4h10a2 2 0 0 1 1.9 1.3L21.5 13v4.5a2.5 2.5 0 0 1-2.5 2.5H5a2.5 2.5 0 0 1-2.5-2.5V13l2.6-7.7A2 2 0 0 1 7 4z" />,
  <path d="M3.8 13.3h4.4l1.5 2.5h4.6l1.5-2.5h4.4" />,
);

export const SearchIcon = icon(
  null,
  null,
  <>
    <circle cx="10.3" cy="10.3" r="6.3" />
    <path d="M15.8 15.8l4.7 4.7" />
  </>,
);

export const SprintIcon = icon(null, null, <path d="M5.5 14v5M12 5v14M18.5 10v9" />);

export const BoardIcon = icon(
  <path d="M5 3.5h2.5A1.5 1.5 0 0 1 9 5v13.5A1.5 1.5 0 0 1 7.5 20H5a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 5 3.5zM11.5 3.5h1.5A1.5 1.5 0 0 1 14.5 5v6A1.5 1.5 0 0 1 13 12.5h-1.5A1.5 1.5 0 0 1 10 11V5a1.5 1.5 0 0 1 1.5-1.5zM17 3.5h2A1.5 1.5 0 0 1 20.5 5v9.5A1.5 1.5 0 0 1 19 16h-2a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 17 3.5z" />,
  null,
);

export const ProgressIcon = icon(
  <rect x="3" y="3" width="18" height="18" rx="5" />,
  <path d="M7.5 14.5l3-3.5 2.5 2 3.5-4.5" />,
);

export const PeopleIcon = icon(
  <>
    <circle cx="9" cy="8" r="4" />
    <path d="M2 18.5a7 7 0 0 1 14 0 1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 2 18.5z" />
  </>,
  null,
  <path d="M16.5 5a3.2 3.2 0 0 1 0 6.2M19 14.8a5.5 5.5 0 0 1 2.5 4.2" />,
);

export const QueriesIcon = icon(
  <rect x="4" y="4" width="16" height="16" rx="4" />,
  <path d="M8 9h8M8 12.5h8M8 16h5" />,
);

export const SettingsIcon = icon(
  <circle cx="12" cy="12" r="6.5" />,
  <circle cx="12" cy="12" r="1.5" />,
  <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.5 1.5M16.9 16.9l1.5 1.5M18.4 5.6l-1.5 1.5M7.1 16.9l-1.5 1.5" />,
);

export const HelpIcon = icon(
  <circle cx="12" cy="12" r="9" />,
  <path d="M9.8 9.5a2.3 2.3 0 1 1 3.3 2.2c-.8.4-1.1.9-1.1 1.6M12 16.6v.1" />,
);

export const StoryIcon = icon(
  <path d="M7 3h10a2.5 2.5 0 0 1 2.5 2.5V20a1 1 0 0 1-1.5.9L12 17.5 6 20.9A1 1 0 0 1 4.5 20V5.5A2.5 2.5 0 0 1 7 3z" />,
);

export const FolderIcon = icon(
  <path d="M5 5h4.5l2.5 2.5H19a2 2 0 0 1 2 2V17a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17V7a2 2 0 0 1 2-2z" />,
  <path d="M7.5 13h9" />,
);

export const BugIcon = icon(
  <rect x="7.5" y="7" width="9" height="13" rx="4.5" />,
  <path d="M12 11v5" />,
  <path d="M4 9.5l3.5 1.7M20 9.5l-3.5 1.7M4 18.5l3.7-2M20 18.5l-3.7-2M9 4l1.4 3M15 4l-1.4 3" />,
);

export const CommentIcon = icon(
  <path d="M6 4h12a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-6l-5 4v-4H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z" />,
  <path d="M8 9h8M8 12.5h4.5" />,
);

export const ClockIcon = icon(
  <circle cx="12" cy="12" r="9" />,
  <path d="M12 7v5.2l3.3 2" />,
);

/** A bell: news about an item. */
export const FollowIcon = icon(
  <path d="M12 2.8a6.3 6.3 0 0 0-6.3 6.3v4.2l-1.6 2.8a1.2 1.2 0 0 0 1 1.8h13.8a1.2 1.2 0 0 0 1-1.8l-1.6-2.8V9.1A6.3 6.3 0 0 0 12 2.8z" />,
  null,
  <path d="M9.8 21h4.4" />,
);

export const SendIcon = icon(
  <path d="M3.5 11.8L20.5 3.5l-6.3 17-3.3-7z" />,
  <path d="M11.3 13.2l3.7-4" />,
);

export const ReplyIcon = icon(
  null,
  null,
  <path d="M9 5.5L4 10.5l5 5M4 10.5h9a7 7 0 0 1 7 7v1.5" />,
);

export const MoveIcon = icon(null, null, <path d="M4 8h15l-3.5-3.5M20 16H5l3.5 3.5" />);

export const StandupIcon = icon(
  <path d="M18.6 4.2a1.2 1.2 0 0 1 1.9 1v12.6a1.2 1.2 0 0 1-1.9 1L13 15.5H6.5a4 4 0 0 1 0-8H13zM7 17h4l.8 2.9a1.3 1.3 0 0 1-1.25 1.6H9.2a1.3 1.3 0 0 1-1.25-1z" />,
  <path d="M7 11.5h4" />,
);

export const WeekIcon = icon(
  <>
    <rect x="3.5" y="5" width="17" height="16" rx="4" />
    <rect x="7" y="2.5" width="2.6" height="5" rx="1.3" />
    <rect x="14.4" y="2.5" width="2.6" height="5" rx="1.3" />
  </>,
  <path d="M7.5 12h9M7.5 16h5" />,
);

export const ConnectionIcon = icon(
  <path d="M6.5 9h11v3.5a5.5 5.5 0 0 1-11 0z" />,
  null,
  <path d="M9 4v4M15 4v4M12 18v3" />,
);

export const OfflineIcon = icon(
  <path d="M7 19a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 17.9 10.1 4.5 4.5 0 0 1 17 19z" />,
  <path d="M12 9.5v5.5M9.5 12.8L12 15.3l2.5-2.5" />,
);

export const AppearanceIcon = icon(
  <path d="M12 3a9 9 0 0 0 0 18c1.4 0 2-.9 2-1.9 0-1.3-1-1.6-1-2.7 0-.9.7-1.5 1.7-1.5H17a4 4 0 0 0 4-4C21 6.3 17 3 12 3z" />,
  <path d="M7.8 12.5v.01M9.5 8.3v.01M14.3 7.5v.01" />,
);

export const PhoneIcon = icon(
  <rect x="6" y="2.5" width="12" height="19" rx="3.5" />,
  <path d="M10.5 17.7h3" />,
);

export const EraserIcon = icon(
  <path d="M13.8 4.3a2 2 0 0 1 2.8 0l3.6 3.6a2 2 0 0 1 0 2.8L12.5 18.4a2 2 0 0 1-1.4.6H8.8a2 2 0 0 1-1.4-.6l-2.8-2.8a2 2 0 0 1 0-2.8z" />,
  <path d="M9 9.2l6.3 6.3" />,
  <path d="M13 20.5h7" />,
);
