/**
 * The breakpoints in theme.css, for code that has to know the screen's size. In
 * rem like the CSS, so both change at the same width when the text is larger.
 * Prefer classes (`md:flex`): they need no script and are right on first paint.
 */
export const SCREENS = {
  sm: '40rem',
  md: '48rem',
  lg: '64rem',
  xl: '80rem',
  '2xl': '96rem',
} as const;

/** A media query for this size and up: `useMediaQuery(from('md'))`. */
export const from = (screen: keyof typeof SCREENS) => `(min-width: ${SCREENS[screen]})`;
