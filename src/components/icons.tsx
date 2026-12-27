import type { ReactNode, SVGProps } from 'react';

/**
 * The app's own solid icons (DESIGN.md › Icons). Shapes fill with the text
 * colour; inner details are cut out in `--icon-cut`, so set that to the colour
 * behind the icon when it isn't a card.
 */
function icon(shape: ReactNode, cut?: ReactNode) {
  return function Icon(props: SVGProps<SVGSVGElement>) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.3}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        {...props}
      >
        <g fill="currentColor">{shape}</g>
        {cut ? <g stroke="var(--icon-cut, var(--card))">{cut}</g> : null}
      </svg>
    );
  };
}

export const WorkIcon = icon(
  <rect x="4" y="4" width="16" height="16" rx="3" />,
  <path d="M8 12.2l2.7 2.7L16 9.5" />,
);

export const InboxIcon = icon(
  <path d="M6.5 5h11L21 13v6H3v-6z" />,
  <path d="M4.5 13h4l1.5 2.5h4L15.5 13h4" />,
);

export const SearchIcon = icon(
  <g fill="none">
    <circle cx="10.5" cy="10.5" r="6" />
    <path d="M15 15l5 5" />
  </g>,
);

export const SprintIcon = icon(<path d="M5 20v-8M12 20V4M19 20v-5" />);

export const StoryIcon = icon(<path d="M5 4h14v16l-7-4-7 4z" />);

export const FolderIcon = icon(
  <path d="M3.5 5.5H10l2 2.5h8.5v11h-17z" />,
  <path d="M7.5 12h9" />,
);

export const BugIcon = icon(
  <>
    <rect x="8" y="7.5" width="8" height="11.5" rx="4" />
    <path d="M4 10l4 1.5M20 10l-4 1.5M4 18l4-2M20 18l-4-2M9 4.5l1.5 3M15 4.5l-1.5 3" />
  </>,
);

export const CommentIcon = icon(
  <path d="M4 5h16v11.5h-9L6.5 20v-3.5H4z" />,
  <path d="M8 9.5h8M8 12.5h5" />,
);

export const ClockIcon = icon(
  <circle cx="12" cy="12" r="8.5" />,
  <path d="M12 7.5V12l3 2" />,
);

/** A bell: news about an item. */
export const FollowIcon = icon(
  <>
    <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z" />
    <path d="M10.5 21.2h3" />
  </>,
);

export const SendIcon = icon(<path d="M4 11.5L20 4l-6 16-3-6.5z" />);

export const ReplyIcon = icon(
  <g fill="none">
    <path d="M9 5.5L4 10.5l5 5M4 10.5h9a7 7 0 0 1 7 7v1.5" />
  </g>,
);

export const MoveIcon = icon(
  <g fill="none">
    <path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5" />
  </g>,
);
