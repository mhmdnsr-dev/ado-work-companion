import type { BrowserContext, Page, Route } from '@playwright/test';

import { isAllowedAdoRequest } from '../../src/lib/server/ado-allowed';
import {
  ALEX,
  CURRENT_SPRINT,
  findQuery,
  FUTURE_SPRINT,
  ITERATION_TREE,
  MEMBERS,
  MOCK_ORG,
  MOCK_PROJECT,
  PROJECTS,
  QUERY_TREE,
  TEAM_SETTINGS,
  TEAMS,
  WIQL_RESULT,
  WORK_ITEM_TYPES,
  WORK_ITEMS,
  type MockWorkItem,
} from './mock-data';

function json(route: Route, body: unknown, status = 200) {
  return route.fulfill({ status, json: body });
}

/** A new revision by `who`, which keeps the old one in the item's history. */
export function changeItem(
  item: MockWorkItem,
  who: { id: string; displayName: string },
  fields: Record<string, unknown>,
) {
  item.history = { ...item.history, [item.rev]: { ...item.fields } };
  Object.assign(item.fields, fields, {
    'System.ChangedBy': who,
    'System.ChangedDate': new Date().toISOString(),
  });
  item.rev += 1;
}

/**
 * Routes every Azure DevOps request made by the app through deterministic mock
 * data. The tests never need a real PAT or network access to Azure DevOps.
 * Returns the page's items, so a test can change one as if someone else did.
 */
export async function installAdoMocks(page: Page) {
  // Per-page copy so PATCHes made by one test never leak into another.
  const store: Record<number, MockWorkItem> = structuredClone(WORK_ITEMS);

  /** What I follow. */
  let subscriptions: { id: string; filter: Record<string, string> }[] = [];

  /** Items the test made through the app. */
  const created = () =>
    Object.keys(store)
      .map(Number)
      .filter((id) => id > 900 && id < 1000);

  await page.route('**/api/ado/**', async (route) => {
    const url = new URL(route.request().url());
    const path = decodeURIComponent(url.pathname);

    // The real proxy forwards only these, so a new request needs a line there.
    const segments = url.pathname.split('/').slice(3).map(decodeURIComponent);
    if (!isAllowedAdoRequest(route.request().method(), segments))
      return json(route, { message: `The proxy refuses ${path}` }, 403);

    if (path.includes('/_apis/connectiondata')) {
      return json(route, {
        authenticatedUser: {
          ...ALEX,
          providerDisplayName: ALEX.displayName,
          properties: { Account: { $value: ALEX.uniqueName } },
        },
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
        workItemRelations: [
          ...[101, 102, 201, 202, 301, 302, 303, 304],
          ...created(),
        ].map((id) => ({ target: { id } })),
      });
    }

    if (/\/teamsettings\/iterations\/[^/]+\/(capacities|teamdaysoff)$/.test(path))
      return json(route, { teamMembers: [], daysOff: [] });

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

    const subscription = /\/_apis\/notification\/subscriptions(?:\/(.+))?$/.exec(path);
    if (subscription) {
      const method = route.request().method();
      if (method === 'GET') return json(route, { value: subscriptions });
      if (method === 'DELETE') {
        subscriptions = subscriptions.filter(({ id }) => id !== subscription[1]);
        return route.fulfill({ status: 204 });
      }
      const { filter } = route.request().postDataJSON() as (typeof subscriptions)[number];
      const added = { id: `follow-${filter.artifactId}`, filter };
      subscriptions = [...subscriptions, added];
      // On a real project the answer didn't lead back to the item.
      return json(route, { id: added.id, filter: { type: 'Artifact' } });
    }

    if (path.includes('/_apis/wit/wiql')) {
      return json(route, {
        ...WIQL_RESULT,
        workItems: [...WIQL_RESULT.workItems, ...created().map((id) => ({ id }))],
      });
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
        changeItem(item, ALEX, { 'System.CommentCount': item.comments.length });
        return json(route, comment);
      }
      if (method === 'PATCH') {
        const comment = item.comments.find(({ id }) => id === Number(comments[2]));
        const format = url.searchParams.get('format');
        // As Azure DevOps does: the format is required.
        if (!comment || !format) return json(route, { message: 'Bad request' }, 400);
        comment.text = (route.request().postDataJSON() as { text: string }).text;
        comment.version = (comment.version ?? 1) + 1;
        changeItem(item, ALEX, {});
        const { reactions: _reactions, ...answer } = comment;
        return json(route, answer);
      }
      if (method === 'DELETE') {
        item.comments = item.comments.filter(({ id }) => id !== Number(comments[2]));
        return route.fulfill({ status: 204 });
      }
      // Newest first, as the app asks for.
      return json(route, {
        comments: [...item.comments].reverse().map((comment) => ({
          ...comment,
          reactions: Object.entries(comment.reactions ?? {}).map(([type, people]) => ({
            type,
            count: people.length,
            isCurrentUserEngaged: people.some(({ id }) => id === ALEX.id),
          })),
        })),
      });
    }

    const reaction =
      /\/workitems\/(\d+)\/comments\/(\d+)\/reactions\/(\w+)(\/users)?$/i.exec(path);
    if (reaction) {
      const [, itemId, commentId, type = ''] = reaction;
      const comment = store[Number(itemId)]?.comments?.find(
        ({ id }) => id === Number(commentId),
      );
      if (!comment) return json(route, { message: 'Comment not found' }, 404);
      comment.reactions ??= {};
      const people = comment.reactions[type] ?? [];
      if (reaction[4]) return json(route, { count: people.length, value: people });
      const others = people.filter(({ id }) => id !== ALEX.id);
      const on = route.request().method() === 'PUT';
      comment.reactions[type] = on ? [...others, ALEX] : others;
      return json(route, { type, commentId: Number(commentId) });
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

    const create = /\/_apis\/wit\/workitems\/\$(.+)$/.exec(path);
    if (create && route.request().method() === 'POST') {
      const id = Math.max(900, ...Object.keys(store).map(Number)) + 1;
      const item: MockWorkItem = {
        id,
        rev: 1,
        fields: {
          'System.Id': id,
          'System.WorkItemType': create[1],
          'System.State': 'New',
          'System.TeamProject': MOCK_PROJECT,
          'System.ChangedDate': new Date().toISOString(),
          'System.ChangedBy': ALEX,
        },
        relations: [],
      };
      for (const { path: target, value } of route.request().postDataJSON() as Array<{
        path: string;
        value: unknown;
      }>) {
        if (target.startsWith('/fields/')) {
          const field = target.slice('/fields/'.length);
          item.fields[field] = field === 'System.AssignedTo' ? ALEX : value;
        } else item.relations.push(value as MockWorkItem['relations'][number]);
      }
      for (const { rel, url: link } of item.relations) {
        const parent = store[Number(link.split('/').pop())];
        if (rel === 'System.LinkTypes.Hierarchy-Reverse')
          parent?.relations.push({
            rel: 'System.LinkTypes.Hierarchy-Forward',
            url: link.replace(/\d+$/, String(id)),
          });
      }
      store[id] = item;
      return json(route, item);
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
