/**
 * The Azure DevOps requests this app makes. The proxies forward these and
 * nothing else, so a mistake elsewhere can't reach the rest of what a token may
 * do. A new call in `src/core/api` needs a line here; the end-to-end tests use
 * the same list and fail without it.
 */
const ID = '[^/]+';
const ITEM = 'wit/workitems/\\d+';
const COMMENT = `${ITEM}/comments/\\d+`;
const REACTION = `${COMMENT}/reactions/${ID}`;
const SPRINT = `work/teamsettings/iterations/${ID}`;
const FOLLOWS = 'notification/subscriptions';

const ALLOWED: Record<string, readonly string[]> = {
  GET: [
    'connectiondata',
    `projects(/${ID})?`,
    `projects/${ID}/teams(/${ID}/members)?`,
    FOLLOWS,
    'wit/queries(/.+)?',
    `wit/wiql/${ID}`,
    `wit/attachments/${ID}`,
    'wit/workitems',
    ITEM,
    `${ITEM}/(revisions|comments)`,
    `${REACTION}/users`,
    `wit/classificationnodes/${ID}`,
    `wit/workitemtypes(/${ID}/states)?`,
    'wit/workitemrelationtypes',
    'work/teamsettings(/iterations)?',
    `${SPRINT}/(workitems|capacities|teamdaysoff|chartimages/burndown)`,
  ],
  POST: [
    'wit/wiql',
    'wit/attachments',
    // The type of the new item: `$Task`.
    'wit/workitems/\\$[^/]+',
    `${ITEM}/comments`,
    FOLLOWS,
  ],
  PATCH: [ITEM, COMMENT],
  PUT: [REACTION],
  DELETE: [ITEM, COMMENT, REACTION, `${FOLLOWS}/${ID}`],
};

const PATTERNS = Object.fromEntries(
  Object.entries(ALLOWED).map(([method, paths]) => [
    method,
    new RegExp(`^(${paths.join('|')})$`, 'i'),
  ]),
);

/** `.` and `..` would move the address after it was checked. */
const moves = (segment: string) => /^\.{0,2}$/.test(segment);

/** Decoded path segments: organization, then maybe project and team, `_apis`, … */
export function isAllowedAdoRequest(
  method: string,
  segments: readonly string[],
): boolean {
  if (segments.some(moves)) return false;
  const start = segments.indexOf('_apis');
  if (start < 1 || start > 3) return false;
  // A slash inside a segment is part of a name, never a step in the path.
  const rest = segments.slice(start + 1).map((segment) => segment.replaceAll('/', '%2F'));
  return PATTERNS[method]?.test(rest.join('/')) ?? false;
}

/** The sprint's history: `{organization}/{project}/_odata/{version}/WorkItemSnapshot`. */
export function isAllowedAnalyticsRequest(
  method: string,
  segments: readonly string[],
): boolean {
  return (
    method === 'GET' &&
    segments.length === 5 &&
    !segments.some(moves) &&
    segments[2] === '_odata' &&
    segments[4] === 'WorkItemSnapshot'
  );
}
