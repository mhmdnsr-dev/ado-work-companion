/**
 * A made-up online shop for the README screenshots. No real people, projects,
 * or items: keep it that way.
 */
import type { MockWorkItem } from '../support/mock-data';

/** A Tuesday afternoon in the middle of the sprint, so every run looks the same. */
export const NOW = new Date(2026, 11, 15, 14, 20);
export const PROJECT = 'Online Shop';

const person = (id: string, displayName: string) => ({
  id,
  displayName,
  uniqueName: `${displayName.split(' ')[0]!.toLowerCase()}@example.com`,
});
export const ME = person('user-1', 'Alex Doe');
const LINA = person('user-2', 'Lina Haddad');
const SAM = person('user-3', 'Sam Peters');
const NOUR = person('user-4', 'Nour Adel');
export const PEOPLE = [ME, LINA, SAM, NOUR];

export const SPRINT = {
  id: 'sprint-24',
  name: 'Sprint 24',
  path: `${PROJECT}\\Sprint 24`,
  attributes: {
    startDate: '2026-12-07T00:00:00Z',
    finishDate: '2026-12-18T00:00:00Z',
    timeFrame: 'current',
  },
};
const NEXT_SPRINT = `${PROJECT}\\Sprint 25`;

const url = (id: number) => `https://dev.azure.com/contoso/_apis/wit/workItems/${id}`;
const hoursAgo = (hours: number) =>
  new Date(NOW.getTime() - hours * 3_600_000).toISOString();
const mention = `<a href="#" data-vss-mention="version:2.0,${ME.id}">@Alex Doe</a>`;

const COMPLETED = 'Microsoft.VSTS.Scheduling.CompletedWork';
const REMAINING = 'Microsoft.VSTS.Scheduling.RemainingWork';

interface Demo {
  type?: string;
  state?: string;
  owner?: typeof ME;
  parent?: number;
  done?: number;
  left?: number;
  /** Hours I logged today, out of `done`. */
  today?: number;
  /** And the day before. */
  yesterday?: number;
  priority?: number;
  sprint?: string;
  description?: string;
  /** Hours since the last change. */
  changed?: number;
  comments?: Array<[who: typeof ME, text: string, hoursAgo: number, likedBy?: typeof ME]>;
}

const DEMO: Record<number, [title: string, demo: Demo]> = {
  2040: [
    'Delivery dates at checkout',
    {
      type: 'User Story',
      state: 'Active',
      owner: LINA,
      description:
        '<p>As a customer, I want to see when my order arrives before I pay, so I can choose the right delivery option.</p>',
      comments: [
        [LINA, 'Design is final. Dates follow the language of the shop.', 50],
        [SAM, 'Test data for split deliveries is on staging.', 27],
      ],
    },
  ],
  2041: [
    'Discount codes in the cart',
    {
      type: 'User Story',
      state: 'Active',
      owner: LINA,
      comments: [[NOUR, 'Two codes on one order are allowed from this sprint.', 30]],
    },
  ],
  2042: ['Faster product search', { type: 'User Story', state: 'New', owner: LINA }],
  2101: [
    'Show the delivery estimate on the checkout page for guests',
    {
      state: 'Active',
      parent: 2040,
      done: 4.5,
      left: 3.5,
      today: 2,
      yesterday: 2.5,
      priority: 1,
      changed: 1,
      description:
        '<p>Show the earliest and latest date under each delivery option. Guests see the estimate for the postcode they typed.</p>',
      comments: [
        [ME, 'The estimate is on staging for signed-in customers.', 22, LINA],
        [
          LINA,
          `${mention} should the date follow the shop language or the phone language?`,
          1.5,
        ],
      ],
    },
  ],
  2102: [
    'Rounding is off by one cent when two codes are used',
    {
      type: 'Bug',
      state: 'Active',
      parent: 2041,
      done: 3,
      left: 1,
      today: 1.5,
      yesterday: 1.5,
      priority: 1,
      changed: 2,
      comments: [[SAM, `${mention} I can still see it with 15% and 5% together.`, 4]],
    },
  ],
  2103: [
    'Add the delivery date to the order email',
    { parent: 2040, left: 3, priority: 2, changed: 26 },
  ],
  2104: [
    'Update the help text for discount codes',
    { parent: 2041, left: 2, priority: 2, changed: 28 },
  ],
  2105: [
    'Total is wrong after removing a code',
    {
      type: 'Bug',
      parent: 2041,
      left: 1.5,
      priority: 2,
      changed: 30,
      comments: [[NOUR, `${mention} steps to reproduce are in the description.`, 20]],
    },
  ],
  2106: [
    'Remember the chosen delivery option',
    { state: 'Resolved', parent: 2040, done: 5, left: 0, yesterday: 1, changed: 24 },
  ],
  2107: [
    'Check codes that have expired',
    {
      state: 'Closed',
      parent: 2041,
      done: 4,
      left: 0,
      today: 1,
      yesterday: 3,
      changed: 5,
    },
  ],
  2108: [
    'Write tests for split deliveries',
    { owner: SAM, parent: 2040, left: 6, changed: 40 },
  ],
  2109: [
    'Show the date in the order history',
    { state: 'Active', owner: NOUR, parent: 2040, done: 2, left: 4, changed: 6 },
  ],
  2110: [
    'Apply a code from a link',
    { state: 'Active', owner: NOUR, parent: 2041, done: 3, left: 2, changed: 7 },
  ],
  2111: [
    'Codes are case sensitive',
    { type: 'Bug', state: 'Closed', owner: SAM, parent: 2041, done: 2, left: 0 },
  ],
  2112: [
    'Measure how long a search takes',
    { state: 'Resolved', owner: SAM, parent: 2042, done: 3, left: 0 },
  ],
  2113: ['Suggest products while typing', { owner: NOUR, parent: 2042, left: 8 }],
  2120: [
    'Keep the filters when going back to the results',
    { parent: 2042, left: 4, sprint: NEXT_SPRINT, changed: 60 },
  ],
};

function build(id: number, title: string, demo: Demo): MockWorkItem {
  const type = demo.type ?? 'Task';
  const children = Object.entries(DEMO).filter(([, [, child]]) => child.parent === id);
  const fields: Record<string, unknown> = {
    'System.Id': id,
    'System.Title': title,
    'System.WorkItemType': type,
    'System.State': demo.state ?? 'New',
    'System.AssignedTo': demo.owner ?? ME,
    'System.ChangedDate': hoursAgo(demo.changed ?? 48),
    'System.ChangedBy': demo.owner ?? ME,
    'System.CreatedDate': hoursAgo(200),
    'System.TeamProject': PROJECT,
    'System.AreaPath': PROJECT,
    'System.IterationPath': demo.sprint ?? SPRINT.path,
    'System.Description': demo.description,
    'System.CommentCount': demo.comments?.length ?? 0,
    'Microsoft.VSTS.Common.Priority': demo.priority ?? 2,
    [COMPLETED]: demo.done,
    [REMAINING]: demo.left,
  };
  // Made last week, then a change for each day with hours. The item is the last one.
  const { done = 0, today = 0, yesterday = 0 } = demo;
  const history: Array<Record<string, unknown>> = [];
  if (today || yesterday)
    history.push({
      ...fields,
      'System.State': 'New',
      'System.ChangedDate': hoursAgo(120),
      [COMPLETED]: done - today - yesterday,
    });
  if (today && yesterday)
    history.push({
      ...fields,
      'System.State': 'Active',
      'System.ChangedDate': hoursAgo(24),
      [COMPLETED]: done - today,
    });
  return {
    id,
    rev: history.length + 1,
    fields,
    history:
      history.length > 0
        ? Object.fromEntries(history.map((values, index) => [index + 1, values]))
        : undefined,
    relations: [
      ...(demo.parent
        ? [{ rel: 'System.LinkTypes.Hierarchy-Reverse', url: url(demo.parent) }]
        : []),
      ...children.map(([child]) => ({
        rel: 'System.LinkTypes.Hierarchy-Forward',
        url: url(Number(child)),
      })),
    ],
    comments: demo.comments?.map(([createdBy, text, ago, likedBy], index) => ({
      id: index + 1,
      text,
      createdBy,
      createdDate: hoursAgo(ago),
      reactions: likedBy ? { like: [likedBy] } : undefined,
    })),
  };
}

export const ITEMS: MockWorkItem[] = Object.entries(DEMO).map(([id, [title, demo]]) =>
  build(Number(id), title, demo),
);

/** Team hours left at the end of each sprint day so far. */
export const BURNDOWN = [58, 55, 52, 49.5, 47, 47, 47, 41, 35].map(
  (TotalRemainingWork, day) => ({
    DateValue: `2026-12-${String(7 + day).padStart(2, '0')}T00:00:00Z`,
    TotalRemainingWork,
  }),
);
