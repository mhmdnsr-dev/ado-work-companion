import { flushSync } from 'react-dom';

/**
 * One rule for the whole app: Back closes what opened last. Everything that
 * opens over a page adds a step to the browser's history, and closing it any
 * other way takes that step out again. The history decides; React only draws.
 */

/** What we keep in a history entry, next to what Next.js keeps there. */
export interface BackEntry {
  /** How many sheets, dialogs and menus are open here. */
  sheets?: number;
  /** This step is one of them, not a page or a work item. */
  sheet?: boolean;
  /** 1 for the item opened first, 2 for one opened from it, and so on. */
  itemDepth?: number;
  /** The page without an item is right before the first one. */
  itemFromPage?: boolean;
  /** `sheets` when the item opened. */
  itemSheets?: number;
  /** Steps back to My Work. Missing when it isn't there, after opening a link. */
  fromHome?: number;
}

interface Layer {
  /** May refuse, for example to ask about unsaved text. The step then returns. */
  close: () => void;
}

const layers: Layer[] = [];
const waiting: Array<() => void> = [];
/** Going back takes a moment. `ours` only takes a closed layer's step out. */
let moving: 'ours' | 'travel' | null = null;
let movingTimer: ReturnType<typeof setTimeout> | undefined;
let planned = false;
/** Where the history and what is open last agreed. */
let settled = { url: '', sheets: 0 };
/**
 * Something stayed open on Back, and nobody has touched the page since. Phone
 * browsers skip steps added now, and with them the whole app, so none are.
 */
let untouched = false;

export function currentEntry(): BackEntry {
  const { sheets, sheet, itemDepth, itemFromPage, itemSheets, fromHome } = (window.history
    .state ?? {}) as BackEntry;
  return { sheets, sheet, itemDepth, itemFromPage, itemSheets, fromHome };
}

/** `fromHome` for a step added on top of this one. */
export function oneFurther() {
  const { fromHome } = currentEntry();
  return fromHome === undefined ? undefined : fromHome + 1;
}

let expected: { path: string; fromHome: number | undefined } | null = null;

/** Next.js writes a new page's entry itself, so its place is noted when it shows. */
export function expectPage(path: string, fromHome: number | undefined) {
  expected = { path, fromHome };
}

export function markPage(path: string) {
  const entry = currentEntry();
  if (entry.fromHome === undefined) {
    const fromHome =
      path === '/my-work' ? 0 : expected?.path === path ? expected.fromHome : undefined;
    if (fromHome !== undefined) window.history.replaceState({ ...entry, fromHome }, '');
  }
  expected = null;
}

/** After React is done, so one sheet replacing another changes nothing. */
function plan() {
  if (planned) return;
  planned = true;
  queueMicrotask(settle);
}

function move(kind: 'ours' | 'travel', steps: number) {
  moving = kind;
  clearTimeout(movingTimer);
  // Nothing to go back to: carry on from here instead of waiting forever.
  movingTimer = setTimeout(() => {
    moving = null;
    window.history.replaceState({ ...currentEntry(), sheet: false }, '');
    plan();
  }, 1000);
  window.history.go(-steps);
}

const address = () => window.location.pathname + window.location.search;

/** Makes the history match what is open. */
function settle() {
  planned = false;
  if (moving) return;
  const { sheets = 0, sheet } = currentEntry();
  if (sheets > layers.length && sheet) {
    move('ours', 1);
    return;
  }
  if (sheets > layers.length)
    window.history.replaceState({ ...currentEntry(), sheets: layers.length }, '');
  for (let count = sheets + 1; count <= layers.length && !untouched; count += 1)
    window.history.pushState(
      { ...currentEntry(), sheets: count, sheet: true, fromHome: oneFurther() },
      '',
    );
  settled = { url: address(), sheets: currentEntry().sheets ?? 0 };
  for (const next of waiting.splice(0)) next();
}

function onPopState() {
  const kind = moving;
  moving = null;
  clearTimeout(movingTimer);
  if (kind !== 'ours') {
    const { sheets = 0 } = currentEntry();
    // A question that has no step of its own takes this Back for itself.
    const hasNoStep = untouched && layers.length > settled.sheets;
    const gone = layers.slice(hasNoStep ? -1 : sheets).reverse();
    if (gone.length > 0) flushSync(() => gone.forEach((layer) => layer.close()));
    const forward = Math.min(layers.length, settled.sheets) - sheets;
    if (forward > 0 && address() === settled.url) {
      // Still open, to ask or because it is saving: return to its step, which is
      // still there, instead of adding one.
      untouched = true;
      move('ours', -forward);
      return;
    }
  }
  // Next.js listens too. A page change before its turn would be undone by it.
  setTimeout(plan);
}

const TOUCHES = ['pointerup', 'click', 'keydown'] as const;

/** Steps may be added again. Browsers don't count Escape as a touch. */
function onTouch(event: Event) {
  if (!untouched || (event instanceof KeyboardEvent && event.key === 'Escape')) return;
  untouched = false;
  plan();
}

/** Starts listening. A reload on an open sheet's step also goes back to its page. */
export function startBackStack() {
  window.addEventListener('popstate', onPopState);
  for (const type of TOUCHES) document.addEventListener(type, onTouch, true);
  plan();
  return () => {
    window.removeEventListener('popstate', onPopState);
    for (const type of TOUCHES) document.removeEventListener(type, onTouch, true);
  };
}

export function addLayer(layer: Layer) {
  layers.push(layer);
  plan();
  return () => {
    layers.splice(layers.indexOf(layer), 1);
    plan();
  };
}

const busy = () =>
  Boolean(moving || planned || layers.length > 0 || currentEntry().sheet);

/**
 * Changes the address once whatever is closing has left the history. Going
 * back at the same time would cancel it. Runs at once when nothing is open.
 */
export function afterClosing(next: () => void) {
  if (!busy()) {
    next();
    return;
  }
  // First let React close what the same tap closes.
  setTimeout(() => {
    waiting.push(next);
    plan();
  });
}

/** Goes back over work items or pages, with anything open on top of them. */
export function travelBack(steps: number, then?: () => void) {
  if (then) waiting.push(then);
  move('travel', steps);
}
