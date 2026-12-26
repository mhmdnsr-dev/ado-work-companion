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
