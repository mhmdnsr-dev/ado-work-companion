import type { BrowserContext, Page, Route } from '@playwright/test';

export const MOCK_ORG = 'contoso';
export const MOCK_PROJECT = 'Mock Project';
export const MOCK_API_VERSION = '7.2-preview';

const ALEX = {
  id: 'user-1',
  displayName: 'Alex Doe',
  uniqueName: 'alex@example.com',
};
const BLAIR = {
  id: 'user-2',
  displayName: 'Blair Smith',
  uniqueName: 'blair@example.com',
};

const TEAMS = [
  {
    id: 'team-alpha',
    name: 'Team Alpha',
    projectName: MOCK_PROJECT,
    description: 'Alpha team',
  },
  {
    id: 'team-beta',
    name: 'Team Beta',
    projectName: MOCK_PROJECT,
    description: 'Beta team',
  },
];

const MEMBERS = [{ identity: ALEX }, { identity: BLAIR }];

const PROJECTS = [
  { id: 'project-alpha', name: 'Alpha Project', state: 'wellFormed' },
  { id: 'project-beta', name: 'Beta Project', state: 'wellFormed' },
];

const WORK_ITEM_TYPES = [
  {
    name: 'Task',
    description: 'A unit of work',
    states: [
      { name: 'New', color: 'b2b2b2', category: 'Proposed' },
      { name: 'Active', color: '007acc', category: 'InProgress' },
      { name: 'Blocked', color: 'b20b1e', category: 'InProgress' },
      { name: 'Closed', color: '339933', category: 'Completed' },
    ],
  },
  { name: 'Bug', description: 'A defect' },
  { name: 'User Story', description: 'A user-facing story' },
  { name: 'Feature', description: 'A feature' },
  { name: 'Epic', description: 'An epic' },
  // Custom process type: rendered with its ADO icon and colour.
  {
    name: 'Meetings',
    description: 'Team meetings',
    color: 'cccccc',
    icon: { id: 'icon_headphone' },
  },
];

const CURRENT_SPRINT = {
  id: 'sprint-current',
  name: 'Sprint Current',
  path: `${MOCK_PROJECT}\\Sprint Current`,
  attributes: {
    startDate: '2026-10-01T00:00:00Z',
    finishDate: '2026-11-11T00:00:00Z',
    timeFrame: 'current',
  },
};

const FUTURE_SPRINT = {
  id: 'sprint-future',
  name: 'Sprint Future',
  path: `${MOCK_PROJECT}\\Sprint Future`,
  attributes: {
    startDate: '2026-11-12T00:00:00Z',
    finishDate: '2026-12-23T00:00:00Z',
    timeFrame: 'future',
  },
};

const ITERATION_TREE = {
  id: 1,
  name: MOCK_PROJECT,
  structureType: 'iteration',
  children: [
    {
      id: 10,
      name: CURRENT_SPRINT.name,
      structureType: 'iteration',
      attributes: CURRENT_SPRINT.attributes,
    },
    {
      id: 11,
      name: FUTURE_SPRINT.name,
      structureType: 'iteration',
      attributes: FUTURE_SPRINT.attributes,
    },
  ],
};

const TEAM_SETTINGS = {
  teamFieldValues: [{ value: MOCK_PROJECT, includeChildren: true }],
  defaultIteration: CURRENT_SPRINT,
};

interface MockWorkItem {
  id: number;
  rev: number;
  fields: Record<string, unknown>;
  relations: Array<{ rel: string; url: string; attributes?: Record<string, unknown> }>;
  /** Field values by revision, for revisions replaced during the test. */
  history?: Record<number, Record<string, unknown>>;
  comments?: Array<{
    id: number;
    text: string;
    createdBy: { id: string; displayName: string };
    createdDate: string;
  }>;
}

function relationUrl(id: number): string {
  return `https://dev.azure.com/${MOCK_ORG}/_apis/wit/workItems/${id}`;
}

function parentRelation(id: number) {
  return {
    rel: 'System.LinkTypes.Hierarchy-Reverse',
    url: relationUrl(id),
  };
}

function childRelation(id: number) {
  return {
    rel: 'System.LinkTypes.Hierarchy-Forward',
    url: relationUrl(id),
  };
}

function fields(params: {
  id: number;
  title: string;
  type: string;
  state: string;
  assignedTo: typeof ALEX | typeof BLAIR;
  changedDate: string;
  remainingWork: number;
}) {
  return {
    'System.Id': params.id,
    'System.Title': params.title,
    'System.WorkItemType': params.type,
    'System.State': params.state,
    'System.AssignedTo': params.assignedTo,
    'System.ChangedDate': params.changedDate,
    'System.CreatedDate': params.changedDate,
    'System.TeamProject': MOCK_PROJECT,
    'System.AreaPath': MOCK_PROJECT,
    'System.IterationPath': `${MOCK_PROJECT}\\Sprint Current`,
    'Microsoft.VSTS.Common.Priority': 2,
    'Microsoft.VSTS.Scheduling.RemainingWork': params.remainingWork,
  };
}

const WORK_ITEMS: Record<number, MockWorkItem> = {
  101: {
    id: 101,
    rev: 1,
    fields: fields({
      id: 101,
      title: 'Implement search',
      type: 'Task',
      state: 'Active',
      assignedTo: ALEX,
      changedDate: '2026-01-03T00:00:00Z',
      remainingWork: 4,
    }),
    relations: [parentRelation(201)],
  },
  102: {
    id: 102,
    rev: 1,
    fields: fields({
      id: 102,
      title: 'Fix login',
      type: 'Bug',
      state: 'New',
      assignedTo: ALEX,
      changedDate: '2026-01-02T00:00:00Z',
      remainingWork: 2,
    }),
    relations: [parentRelation(202)],
  },
  201: {
    id: 201,
    rev: 1,
    fields: fields({
      id: 201,
      title: 'Search experience',
      type: 'User Story',
      state: 'Active',
      assignedTo: ALEX,
      changedDate: '2026-01-05T00:00:00Z',
      remainingWork: 0,
    }),
    // 999 is intentionally missing from the batch response. It exercises the
    // null-entry guard when Azure omits a deleted/missing linked work item.
    relations: [
      childRelation(101),
      childRelation(301),
      childRelation(304),
      childRelation(999),
    ],
  },
  202: {
    id: 202,
    rev: 1,
    fields: fields({
      id: 202,
      title: 'Authentication',
      type: 'User Story',
      state: 'Active',
      assignedTo: ALEX,
      changedDate: '2026-01-04T00:00:00Z',
      remainingWork: 0,
    }),
    relations: [
      parentRelation(401),
      childRelation(102),
      childRelation(302),
      childRelation(303),
    ],
  },
  // Ancestors above "Authentication": loaded only as context rows.
  401: {
    id: 401,
    rev: 1,
    fields: fields({
      id: 401,
      title: 'Sign-in revamp',
      type: 'Feature',
      state: 'Active',
      assignedTo: ALEX,
      changedDate: '2025-12-01T00:00:00Z',
      remainingWork: 0,
    }),
    relations: [parentRelation(501), childRelation(202), childRelation(203)],
  },
  501: {
    id: 501,
    rev: 1,
    fields: fields({
      id: 501,
      title: 'Customer portal',
      type: 'Epic',
      state: 'Active',
      assignedTo: ALEX,
      changedDate: '2025-11-01T00:00:00Z',
      remainingWork: 0,
    }),
    relations: [childRelation(401)],
  },
  301: {
    id: 301,
    rev: 1,
    fields: fields({
      id: 301,
      title: 'QA search',
      type: 'Task',
      state: 'New',
      assignedTo: BLAIR,
      changedDate: '2026-01-01T00:00:00Z',
      remainingWork: 3,
    }),
    relations: [parentRelation(201)],
  },
  304: {
    id: 304,
    rev: 1,
    fields: fields({
      id: 304,
      title: 'Search sync meeting',
      type: 'Meetings',
      state: 'New',
      assignedTo: BLAIR,
      changedDate: '2025-12-29T00:00:00Z',
      remainingWork: 1,
    }),
    relations: [parentRelation(201)],
  },
  302: {
    id: 302,
    rev: 1,
    fields: fields({
      id: 302,
      title: 'Write auth tests',
      type: 'Task',
      state: 'New',
      assignedTo: BLAIR,
      changedDate: '2025-12-31T00:00:00Z',
      remainingWork: 5,
    }),
    relations: [parentRelation(202)],
  },
  303: {
    id: 303,
    rev: 1,
    fields: fields({
      id: 303,
      title: 'Token refresh',
      type: 'Bug',
      state: 'Active',
      assignedTo: BLAIR,
      changedDate: '2025-12-30T00:00:00Z',
      remainingWork: 1,
    }),
    relations: [parentRelation(202)],
  },
};

// Saved queries: personal and shared folders, one nested folder.
const QUERY_TREE = [
  {
    id: 'folder-mine',
    name: 'My Queries',
    path: 'My Queries',
    isFolder: true,
    hasChildren: true,
    isPublic: false,
    children: [
      {
        id: 'q-my-active',
        name: 'My active tasks',
        path: 'My Queries/My active tasks',
        queryType: 'flat',
        isPublic: false,
        wiql: 'SELECT [System.Id] FROM WorkItems WHERE [System.AssignedTo] = @Me',
      },
    ],
  },
  {
    id: 'folder-shared',
    name: 'Shared Queries',
    path: 'Shared Queries',
    isFolder: true,
    hasChildren: true,
    isPublic: true,
    children: [
      {
        id: 'q-active-bugs',
        name: 'Active bugs',
        path: 'Shared Queries/Active bugs',
        queryType: 'flat',
        isPublic: true,
        wiql: "SELECT [System.Id] FROM WorkItems WHERE [System.WorkItemType] = 'Bug'",
      },
      {
        id: 'folder-sprint',
        name: 'Sprint',
        path: 'Shared Queries/Sprint',
        isFolder: true,
        hasChildren: true,
        isPublic: true,
        children: [
          {
            id: 'q-sprint-tasks',
            name: 'Current sprint tasks',
            path: 'Shared Queries/Sprint/Current sprint tasks',
            queryType: 'flat',
            isPublic: true,
            wiql: 'SELECT [System.Id] FROM WorkItems WHERE [System.IterationPath] = @CurrentIteration',
          },
        ],
      },
    ],
  },
];

function findQuery(nodes: typeof QUERY_TREE, key: string): unknown {
  for (const node of nodes as Array<Record<string, unknown>>) {
    if (node.id === key || node.path === key) return node;
    const found = findQuery((node.children ?? []) as typeof QUERY_TREE, key);
    if (found) return found;
  }
  return null;
}

const WIQL_RESULT = {
  queryType: 'flat',
  queryResultType: 'workitem',
  asOf: '2026-01-06T00:00:00Z',
  workItems: [{ id: 101 }, { id: 102 }],
};

function json(route: Route, body: unknown, status = 200) {
  return route.fulfill({ status, json: body });
}

/**
 * Routes every Azure DevOps request made by the app through deterministic mock
 * data. The tests never need a real PAT or network access to Azure DevOps.
 * Returns the page's items, so a test can change one as if someone else did.
 */
export async function installAdoMocks(page: Page) {
  // Per-page copy so PATCHes made by one test never leak into another.
  const store: Record<number, MockWorkItem> = structuredClone(WORK_ITEMS);

  await page.route('**/api/ado/**', async (route) => {
    const url = new URL(route.request().url());
    const path = decodeURIComponent(url.pathname);

    if (path.includes('/_apis/connectiondata')) {
      return json(route, {
        authenticatedUser: { ...ALEX, providerDisplayName: ALEX.displayName },
      });
    }

    if (path.includes('/_apis/wit/workitemtypes/') && path.endsWith('/states')) {
      return json(route, {
        count: 5,
        value: [
          { name: 'New', color: 'b2b2b2', category: 'Proposed' },
          { name: 'Active', color: '007acc', category: 'InProgress' },
          { name: 'Resolved', color: 'ff9d00', category: 'Resolved' },
          { name: 'Closed', color: '339933', category: 'Completed' },
          { name: 'Removed', color: 'ffffff', category: 'Removed' },
        ],
      });
    }

    if (path.includes('/_apis/wit/workitemtypes')) {
      return json(route, { count: WORK_ITEM_TYPES.length, value: WORK_ITEM_TYPES });
    }

    if (path.includes('/_apis/wit/classificationnodes/iterations')) {
      return json(route, ITERATION_TREE);
    }

    if (
      path.includes('/_apis/work/teamsettings/iterations/') &&
      path.endsWith('/workitems')
    ) {
      return json(route, {
        workItemRelations: [101, 102, 201, 202, 301, 302, 303, 304].map((id) => ({
          target: { id },
        })),
      });
    }

    if (path.includes('/_apis/work/teamsettings/iterations')) {
      return json(route, {
        count: 2,
        value: [CURRENT_SPRINT, FUTURE_SPRINT],
      });
    }

    if (path.endsWith('/_apis/work/teamsettings')) {
      return json(route, TEAM_SETTINGS);
    }

    if (path.includes('/_apis/wit/queries')) {
      const key = decodeURIComponent(path.split('/_apis/wit/queries/')[1] ?? '');
      if (!key) return json(route, { count: QUERY_TREE.length, value: QUERY_TREE });
      const query = findQuery(QUERY_TREE, key);
      return query
        ? json(route, query)
        : json(route, { message: 'Query not found' }, 404);
    }

    if (path.includes('/_apis/wit/wiql')) {
      return json(route, WIQL_RESULT);
    }

    const comments = /\/workitems\/(\d+)\/comments(?:\/(\d+))?$/i.exec(path);
    if (comments) {
      const item = store[Number(comments[1])];
      if (!item) return json(route, { message: 'Work item not found' }, 404);
      item.comments ??= [];
      const method = route.request().method();
      if (method === 'POST') {
        const comment = {
          id: item.comments.length + 1,
          text: (route.request().postDataJSON() as { text: string }).text,
          createdBy: ALEX,
          createdDate: new Date().toISOString(),
        };
        item.comments.push(comment);
        item.rev += 1;
        return json(route, comment);
      }
      if (method === 'DELETE') {
        item.comments = item.comments.filter(({ id }) => id !== Number(comments[2]));
        return route.fulfill({ status: 204 });
      }
      // Newest first, as the app asks for.
      return json(route, { comments: [...item.comments].reverse() });
    }

    const revisions = /\/workitems\/(\d+)\/revisions$/i.exec(path);
    if (revisions) {
      // Oldest first, like ADO.
      const item = store[Number(revisions[1])];
      const skip = Number(url.searchParams.get('$skip') ?? 0);
      const top = Number(url.searchParams.get('$top') ?? 200);
      const all = Array.from({ length: item?.rev ?? 0 }, (_, index) => ({
        id: item?.id,
        rev: index + 1,
        // Revisions made during the test keep the values they had.
        fields: item?.history?.[index + 1] ?? item?.fields,
      }));
      return json(route, { value: all.slice(skip, skip + top) });
    }

    if (path.includes('/_apis/wit/workitems')) {
      const idsParam = url.searchParams.get('ids');
      if (idsParam) {
        const ids = idsParam
          .split(',')
          .map((id) => Number(id))
          .filter((id) => Number.isInteger(id) && id > 0);
        return json(route, {
          count: ids.length,
          value: ids.map((id) => store[id] ?? null),
        });
      }

      const singleMatch = /\/workitems\/(\d+)$/.exec(path);
      const singleId = singleMatch ? Number(singleMatch[1]) : NaN;
      const singleItem = Number.isInteger(singleId) ? store[singleId] : undefined;
      if (singleItem && route.request().method() === 'PATCH') {
        const operations = (route.request().postDataJSON() ?? []) as Array<{
          op: string;
          path: string;
          value?: unknown;
        }>;
        const expected = operations.find(
          (operation) => operation.op === 'test' && operation.path === '/rev',
        );
        if (expected && expected.value !== singleItem.rev) {
          return json(
            route,
            {
              message: 'TF26071: This work item has been changed by someone else.',
              typeKey: 'WorkItemRevisionMismatchException',
            },
            412,
          );
        }
        singleItem.history = {
          ...singleItem.history,
          [singleItem.rev]: { ...singleItem.fields },
        };
        for (const operation of operations) {
          const position = /^\/relations\/(\d+)$/.exec(operation.path);
          if (operation.op === 'remove' && position)
            singleItem.relations.splice(Number(position[1]), 1);
          if (!operation.path.startsWith('/fields/')) continue;
          const field = operation.path.slice('/fields/'.length);
          if (operation.op === 'remove') delete singleItem.fields[field];
          else singleItem.fields[field] = operation.value;
        }
        singleItem.rev += 1;
        singleItem.fields['System.ChangedBy'] = ALEX;
        singleItem.fields['System.ChangedDate'] = new Date().toISOString();
        return json(route, singleItem);
      }
      if (singleItem) return json(route, singleItem);
      return json(route, { message: 'Work item not found' }, 404);
    }

    if (
      path.includes('/_apis/projects/') &&
      path.includes('/teams/') &&
      path.endsWith('/members')
    ) {
      return json(route, { count: MEMBERS.length, value: MEMBERS });
    }

    if (path.includes('/_apis/projects/') && path.endsWith('/teams')) {
      return json(route, { count: TEAMS.length, value: TEAMS });
    }

    if (path.endsWith('/_apis/projects')) {
      return json(route, { count: PROJECTS.length, value: PROJECTS });
    }

    return json(route, { count: 0, value: [] });
  });

  await page.route('**/api/analytics/**', async (route) => {
    return json(route, { count: 0, value: [] });
  });

  return store;
}

/**
 * Authenticates the browser context with the real local config route using a
 * fake PAT, then stores the same organization/project the mocks expect. The
 * fake PAT never reaches Azure DevOps because /api/ado/** is intercepted.
 */
export async function configureMockConnection(
  page: Page,
  options: { organization?: string; project?: string } = {},
) {
  const organization = options.organization ?? MOCK_ORG;
  const project = options.project ?? MOCK_PROJECT;

  await page.goto('/help');
  await page.evaluate(
    ({ org, nextProject }) => {
      localStorage.setItem('ado.organization', org);
      localStorage.setItem('ado.apiVersion', '7.2-preview');
      if (nextProject) localStorage.setItem('ado.project', nextProject);
      else localStorage.removeItem('ado.project');
    },
    { org: organization, nextProject: project },
  );

  // /api/config is rate limited (30 writes / 15 min per IP, as in production),
  // so each worker signs in once and reuses the encrypted session cookie.
  if (sessionCookies) {
    await page.context().addCookies(sessionCookies);
    return;
  }
  const response = await page.request.post('/api/config', {
    data: { pat: 'mock-playwright-pat', cookieLifetime: '14d' },
  });
  if (!response.ok()) {
    throw new Error(`Could not configure mock connection: HTTP ${response.status()}`);
  }
  sessionCookies = await page.context().cookies();
}

/** Session cookies from this worker's first sign-in (module scope = per worker). */
let sessionCookies: Awaited<ReturnType<BrowserContext['cookies']>> | null = null;
