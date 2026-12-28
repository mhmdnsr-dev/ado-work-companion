import fs from 'node:fs';
import path from 'node:path';

import { __unstable__loadDesignSystem as loadDesignSystem } from 'tailwindcss';
import ts from 'typescript';
import { beforeAll, describe, expect, it } from 'vitest';

import { cn } from '@/lib/utils';
import { SCREENS } from '@/lib/screens';

import { DESIGN_RULES } from '../../../eslint/design-rules.mjs';

const root = process.cwd();
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8');
const theme = read('src/app/styles/theme.css');
const colors = read('src/app/styles/colors.css');

/** The names theme.css gives to one kind of value: `names('radius')`. */
const names = (kind: string) =>
  [...theme.matchAll(new RegExp(`^  --${kind}-([a-z0-9-]+):`, 'gm'))].map(
    ([, name]) => name!,
  );

describe('every class exists', () => {
  /** Ours that aren't Tailwind's: in our CSS, or only there for another class to look at. */
  const ours = new Set(
    ['globals.css', 'styles/utilities.css'].flatMap((file) =>
      [...read(`src/app/${file}`).matchAll(/\.([a-z][\w-]*)/g)].map(([, name]) => name!),
    ),
  );
  const isMarker = (name: string) => /^(group|peer)(\/|$)|^toaster$/.test(name);
  let unknown: (classes: string[]) => string[];

  beforeAll(async () => {
    const system = await loadDesignSystem(read('src/app/globals.css'), {
      base: path.join(root, 'src/app'),
      loadStylesheet: (id, base) => {
        const packages: Record<string, string> = {
          tailwindcss: 'tailwindcss/index.css',
          'tw-animate-css': 'tw-animate-css/dist/tw-animate.css',
        };
        const file = packages[id]
          ? path.join(root, 'node_modules', packages[id])
          : path.resolve(base, id);
        const content = fs.readFileSync(file, 'utf8');
        return Promise.resolve({ path: file, base: path.dirname(file), content });
      },
    });
    unknown = (classes) => {
      const css = system.candidatesToCss(classes);
      return classes.filter((name, i) => !css[i] && !ours.has(name) && !isMarker(name));
    };
  });

  /** Text in `className`, `cn` and `cva`, but not what it is compared with or named by. */
  function classesIn(file: string) {
    const source = ts.createSourceFile(
      file,
      read(file),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    const sure = new Set<string>();
    const lists: string[][] = [];
    const visit = (node: ts.Node, isClass: boolean): void => {
      if (ts.isStringLiteralLike(node)) {
        const words = node.text.split(/\s+/).filter(Boolean);
        if (isClass) words.forEach((word) => sure.add(word));
        else if (words.length > 1) lists.push(words);
        return;
      }
      if (ts.isJsxAttribute(node)) {
        const inside = /^className$|ClassName$/.test(node.name.getText());
        if (node.initializer) visit(node.initializer, inside);
        return;
      }
      if (ts.isCallExpression(node)) {
        const inside = /^(cn|cva)$/.test(node.expression.getText());
        node.arguments.forEach((argument) => visit(argument, inside));
        return;
      }
      if (ts.isConditionalExpression(node)) {
        visit(node.condition, false);
        visit(node.whenTrue, isClass);
        visit(node.whenFalse, isClass);
        return;
      }
      if (ts.isBinaryExpression(node)) {
        const compares = !/^(&&|\|\||\?\?|\+)$/.test(node.operatorToken.getText());
        visit(node.left, isClass && !compares && node.operatorToken.getText() !== '&&');
        visit(node.right, isClass && !compares);
        return;
      }
      if (ts.isPropertyAssignment(node)) {
        if (node.name.getText() === 'defaultVariants') return;
        visit(node.initializer, isClass);
        return;
      }
      if (ts.isElementAccessExpression(node)) return;
      ts.forEachChild(node, (child) => visit(child, isClass));
    };
    visit(source, false);
    return { sure: [...sure], lists };
  }

  const files = fs
    .readdirSync(path.join(root, 'src'), { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file) && !file.includes('.test.'))
    .map((file) => path.join('src', file));

  it('in the app', () => {
    const found = files.flatMap((file) => {
      const { sure, lists } = classesIn(file);
      const wrong = new Set(unknown(sure));
      // A list kept in a constant: text where most words are classes.
      for (const words of lists) {
        const missing = unknown(words);
        if (missing.length * 2 < words.length) missing.forEach((name) => wrong.add(name));
      }
      return [...wrong].map((name) => `${file}: ${name}`);
    });
    expect(found).toEqual([]);
  });

  it('and one that does nothing is noticed', () => {
    const wrong = ['bg-red-500', 'rounded', 'rounded-3xl', 'shadow-lg', 'duration-fast'];
    expect(unknown([...wrong, 'bg-card', 'touch-target'])).toEqual(wrong);
  });
});

describe('ESLint', () => {
  const advice = (classes: string) =>
    DESIGN_RULES.filter(({ pattern }) => pattern.test(classes)).map((r) => r.message);

  it.each([
    ['text-sm', 'type style'],
    ['font-bold', 'type style'],
    ['md:bg-red-500', 'colour'],
    ['text-white', 'colour'],
    ['bg-[#fff]', 'colour'],
    ['rounded-[1.375rem]', 'corner'],
    ['rounded-t-3xl', 'corner'],
    ['shadow-lg', 'shadow'],
    ['z-40', 'layer'],
    ['-z-10', 'layer'],
    ['duration-300', 'motion'],
    ['duration-(--duration-quick)', 'motion'],
    ['h-11', 'control height'],
    ['min-h-13', 'control height'],
    ['p-[5px]', 'step'],
    ['max-w-[12rem]', 'step'],
  ])('refuses %s and says what to use', (wrong, topic) => {
    const found = advice(`flex ${wrong} gap-2`);
    expect(found.join(' ')).toContain(topic);
  });

  it('accepts the names, the steps and sizes worked out from the screen', () => {
    const fine =
      'text-item font-semibold bg-card text-on-fill rounded-xl rounded-full rounded-[inherit] shadow-raised shadow-none -z-raised z-bar duration-quick ease-standard h-control size-4 w-12 p-1.25 px-page pb-[calc(--spacing(4)+env(safe-area-inset-bottom))] size-[min(2rem,9vw)] text-white-space';
    expect(advice(fine)).toEqual([]);
  });
});

describe('copies of theme.css stay the same', () => {
  it('screens.ts has the breakpoints', () => {
    const inCss = Object.fromEntries(
      [...theme.matchAll(/--breakpoint-([a-z0-9]+): ([\d.]+rem)/g)].map((m) => [
        m[1],
        m[2],
      ]),
    );
    expect(SCREENS).toEqual(inCss);
  });

  it.each([
    ['radius', 'rounded', 'full'],
    ['shadow', 'shadow', 'none'],
    ['spacing', 'px', '4'],
    ['transition-duration', 'duration', '150'],
    ['z-index', 'z', '0'],
  ])('cn knows each %s name', (kind, prefix, other) => {
    expect(names(kind).length).toBeGreaterThan(2);
    for (const name of names(kind))
      expect(cn(`${prefix}-${other} ${prefix}-${name}`)).toBe(`${prefix}-${name}`);
  });

  it('cn keeps a text style beside a text colour', () => {
    const styles = names('text').filter((name) => !name.includes('--'));
    expect(styles).toHaveLength(8);
    for (const style of styles)
      expect(cn(`text-${style} text-action`)).toBe(`text-${style} text-action`);
  });

  it('the browser and the installed app start in our colours', () => {
    const [light, dark] = [...read('src/app/layout.tsx').matchAll(/color: '(#\w+)'/g)];
    const manifest = JSON.parse(read('public/manifest.json')) as Record<string, string>;
    expect(light![1]).toBe(hex(rgb('background', 'light')));
    expect(dark![1]).toBe(hex(rgb('background', 'dark')));
    expect(manifest.background_color).toBe(hex(rgb('background', 'light')));
    expect(manifest.theme_color).toBe(hex(rgb('primary', 'light')));
  });
});

describe('text can be read', () => {
  const PAIRS = [
    ['foreground', 'background'],
    ['card-foreground', 'card'],
    ['popover-foreground', 'popover'],
    ['muted-foreground', 'background'],
    ['muted-foreground', 'card'],
    ['muted-foreground', 'muted'],
    ['primary-foreground', 'primary'],
    ['action', 'background'],
    ['action', 'card'],
    ['action', 'accent'],
    ['accent-foreground', 'accent'],
    ['secondary-foreground', 'secondary'],
    ['story-foreground', 'story'],
    ['hours-text', 'card'],
    ['hours-text', 'hours-soft'],
    ['alert-foreground', 'alert'],
    ['alert-text', 'card'],
    ['alert-text', 'alert-soft'],
    ['destructive', 'card'],
    ['foreground', 'warning-soft'],
    ['muted-foreground', 'accent'],
    ['card', 'state-proposed'],
    ['card', 'state-in-progress'],
    ['warning-foreground', 'state-resolved'],
    ['warning-foreground', 'state-completed'],
    ['success-foreground', 'success'],
    ['sidebar-foreground', 'sidebar'],
    ['sidebar-primary-foreground', 'sidebar-primary'],
    ...[1, 2, 3, 4, 5, 6, 7, 8].flatMap((tone) => [
      ['on-fill', `tone-${tone}-deep`],
      ['foreground', `tone-${tone}-soft`],
      ['muted-foreground', `tone-${tone}-soft`],
      [`tone-${tone}-text`, `tone-${tone}-soft`],
      [`tone-${tone}-text`, 'card'],
    ]),
  ] as [string, string][];

  it.each(['light', 'dark'] as const)('in %s', (mode) => {
    const luminance = (name: string) => {
      const [r, g, b] = rgb(name, mode);
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const tooClose = PAIRS.flatMap(([text, ground]) => {
      const [high, low] = [luminance(text), luminance(ground)].sort((a, b) => b - a);
      const ratio = (high! + 0.05) / (low! + 0.05);
      return ratio < 4.5 ? [`${text} on ${ground}: ${ratio.toFixed(2)}`] : [];
    });
    expect(tooClose).toEqual([]);
  });
});

/** A colour of colors.css in linear light, 0 to 1. Dark falls back to light, as in CSS. */
function rgb(name: string, mode: 'light' | 'dark'): number[] {
  if (name === 'on-fill') return [1, 1, 1];
  const [light, dark] = colors.split(/^\.dark \{/m);
  const shared = new RegExp(`^  --${name}: var\\(--([\\w-]+)\\)`, 'm');
  const same = shared.exec(mode === 'dark' ? dark! : light!);
  if (same) return rgb(same[1]!, mode);
  const find = (block: string) =>
    new RegExp(`^  --${name}: oklch\\(([\\d.]+) ([\\d.]+) ([\\d.]+)\\)`, 'm').exec(block);
  const match = (mode === 'dark' && find(dark!)) || find(light!);
  if (!match) throw new Error(`--${name} isn't an oklch colour in colors.css`);
  const [L, C, H] = match.slice(1).map(Number) as [number, number, number];
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((value) => Math.min(1, Math.max(0, value)));
}

function hex(linear: number[]): string {
  const parts = linear.map((v) =>
    Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)),
  );
  return `#${parts.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}
