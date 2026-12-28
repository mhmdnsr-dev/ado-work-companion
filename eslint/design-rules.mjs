/**
 * Style values come from src/app/styles (DESIGN.md > Which value do I use?).
 * Each rule catches a value someone made up and says what to use instead. A class
 * that doesn't exist at all is caught by `design-standard.test.ts`.
 *
 * Nothing fits? Add a name to theme.css and to the table in DESIGN.md. Don't
 * disable a rule in a component.
 */
const START = '(^|[\\s:!-])';
const END = '(?![\\w-])';
const HUES =
  'red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone';
const PAINTS =
  'bg|text|border|ring|ring-offset|outline|fill|stroke|from|via|to|shadow|divide|accent|caret|decoration|placeholder';

const RULES = [
  [
    `${START}(text-(xs|sm|base|lg|[2-9]?xl|\\[([\\d.]|min|max|clamp|calc))|font-(thin|extralight|light|medium|bold|black)${END}|leading-|tracking-)`,
    'Use a type style: text-display, title, heading, item, body, label, meta, or micro.',
  ],
  [
    `${START}(${PAINTS})-((${HUES})-\\d+|(white|black)${END}|\\[(#|rgb|hsl|okl))`,
    'Use a colour from theme.css: bg-card, text-muted-foreground, text-action. On a strong colour: text-on-fill. Behind a sheet: bg-scrim/50.',
  ],
  [
    `${START}rounded(-[trblse]{1,2})?-([234]xl${END}|\\[(?!inherit))`,
    'Use a named corner: rounded-xl for cards, lg inside a card, md for menus, full for pills. DESIGN.md has the rest.',
  ],
  [
    `${START}shadow-((2xs|xs|sm|md|lg|xl|2xl)${END}|\\[)`,
    'Use a named shadow, only for what floats: shadow-raised for menus, shadow-floating for bars and dialogs, shadow-panel or shadow-dock at the bottom edge.',
  ],
  [
    `${START}z-(\\d|\\[|\\()`,
    'Use a named layer: z-raised, z-sticky, z-header, z-bar, or z-overlay.',
  ],
  [
    `${START}(duration-(\\d|\\[|\\()|ease-((in|out|in-out)${END}|\\[|\\())`,
    'Use named motion: duration-quick, short, moderate, long, or slow, with ease-standard or ease-emphasized.',
  ],
  [
    `${START}((min-)?h|size)-(1[123](\\.5)?${END}|\\[4[4-9]px)`,
    'Use a control height: control (44px), control-md (48px), control-field (50px), or control-lg (52px). <Button>, <Input> and <SelectTrigger> have the right one already.',
  ],
  [
    `-\\[-?[\\d.]+(px|rem|em)\\]`,
    'Use a step (p-4, max-w-48; quarter steps work too: p-1.25) or a named space: page, card, or panel. A step is 4px.',
  ],
];

/** The type and message of every rule, for ESLint and for the test of the rules. */
export const DESIGN_RULES = RULES.map(([pattern, message]) => ({
  pattern: new RegExp(pattern),
  message,
}));

export const designRules = {
  files: ['src/**/*.{ts,tsx}'],
  ignores: ['src/**/*.test.ts'],
  rules: {
    'no-restricted-syntax': [
      'error',
      ...RULES.flatMap(([pattern, message]) => {
        const regex = `/${pattern.replaceAll('/', '\\/')}/`;
        return [
          { selector: `Literal[value=${regex}]`, message },
          { selector: `TemplateElement[value.raw=${regex}]`, message },
        ];
      }),
    ],
  },
};
