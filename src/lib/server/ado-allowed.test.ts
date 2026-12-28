import { describe, expect, it } from 'vitest';

import { isAllowedAdoRequest, isAllowedAnalyticsRequest } from './ado-allowed';

const ado = (request: string) => {
  const [method, path] = request.split(' ', 2);
  return isAllowedAdoRequest(method!, path!.split('/').map(decodeURIComponent));
};

describe('isAllowedAdoRequest', () => {
  it.each([
    'GET contoso/_apis/connectiondata',
    'GET contoso/_apis/projects',
    'GET contoso/_apis/projects/Shop%20App/teams/Team%2FOne/members',
    'GET contoso/Shop/_apis/wit/queries/Shared%20Queries/My%20bugs',
    'GET contoso/Shop/_apis/wit/workItems/12/comments',
    'GET contoso/Shop/_apis/wit/attachments/0f8fad5b-d9cb-469f-a165-70867728950e',
    'GET contoso/Shop/Team%20One/_apis/work/teamsettings/iterations/abc/chartimages/burndown',
    'POST contoso/Shop/_apis/wit/workitems/$User%20Story',
    'POST contoso/Shop/_apis/wit/wiql',
    'PATCH contoso/Shop/_apis/wit/workitems/12',
    'PATCH contoso/Shop/_apis/wit/workItems/12/comments/3',
    'PUT contoso/Shop/_apis/wit/workItems/12/comments/3/reactions/like',
    'DELETE contoso/Shop/_apis/wit/workItems/12/comments/3',
    'DELETE contoso/_apis/notification/subscriptions/7',
  ])('forwards %s', (request) => {
    expect(ado(request)).toBe(true);
  });

  it.each([
    ['a part of Azure DevOps the app does not use', 'GET contoso/_apis/git/repositories'],
    ['deleting a project', 'DELETE contoso/_apis/projects/abc'],
    ['changing team settings', 'PATCH contoso/Shop/_apis/work/teamsettings'],
    ['many items at once', 'POST contoso/Shop/_apis/wit/workitemsbatch'],
    ['a method it does not use', 'HEAD contoso/_apis/projects'],
    ['no organization', 'GET _apis/projects'],
    ['an ordinary page', 'GET contoso/Shop/_workitems/edit/12'],
    ['steps up', 'GET contoso/Shop/_apis/wit/queries/../../git/repositories'],
    ['hidden steps up', 'GET contoso/Shop/_apis/wit/queries/%2E%2E/%2E%2E/git'],
    ['an empty step', 'GET contoso/_apis//projects'],
    ['a slash hidden in an ID', 'PATCH contoso/Shop/_apis/wit/workitems%2F12'],
  ])('refuses %s', (_name, request) => {
    expect(ado(request)).toBe(false);
  });
});

describe('isAllowedAnalyticsRequest', () => {
  const path = ['contoso', 'Shop', '_odata', 'v4.0-preview', 'WorkItemSnapshot'];

  it('forwards reading the sprint history only', () => {
    expect(isAllowedAnalyticsRequest('GET', path)).toBe(true);
    expect(isAllowedAnalyticsRequest('POST', path)).toBe(false);
    expect(isAllowedAnalyticsRequest('GET', [...path.slice(0, 4), 'Users'])).toBe(false);
    expect(isAllowedAnalyticsRequest('GET', ['..', ...path.slice(1)])).toBe(false);
  });
});
