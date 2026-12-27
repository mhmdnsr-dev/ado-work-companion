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

export function currentEntry(): BackEntry {
  const { sheets, sheet, itemDepth, itemFromPage, itemSheets } = (window.history.state ??
    {}) as BackEntry;
  return { sheets, sheet, itemDepth, itemFromPage, itemSheets };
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
  for (let count = sheets + 1; count <= layers.length; count += 1)
    window.history.pushState({ ...currentEntry(), sheets: count, sheet: true }, '');
  for (const next of waiting.splice(0)) next();
}

function onPopState() {
  const kind = moving;
  moving = null;
  clearTimeout(movingTimer);
  if (kind !== 'ours') {
    const gone = layers.slice(currentEntry().sheets ?? 0).reverse();
    if (gone.length > 0) flushSync(() => gone.forEach((layer) => layer.close()));
  }
  plan();
}

/** Starts listening. A reload on an open sheet's step also goes back to its page. */
export function startBackStack() {
  window.addEventListener('popstate', onPopState);
  plan();
  return () => window.removeEventListener('popstate', onPopState);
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

/** Goes back over work items, with anything open on top of them. */
export function travelBack(steps: number) {
  move('travel', steps);
}

/** A tap on this link must wait for something that is closing. */
export const mustWait = busy;
