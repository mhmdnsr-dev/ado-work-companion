export type {
  AdoAppSettings,
  AdoConnectionConfig,
  AdoRuntimeCredentials,
  ConnectionHealth,
  ConnectionStatus,
  ThemePreference,
} from './config';
export { AdoClientError, WorkItemConflictError } from './errors';
export type { AdoErrorKind, AdoErrorPayload } from './errors';
export type {
  HttpClient,
  HttpHeaders,
  HttpRequest,
  HttpResponse,
  RequestInspectionRecord,
} from './http';
export type {
  AdoListResponse,
  AuthenticatedUser,
  ConnectionData,
  ProjectState,
  ProjectVisibility,
  ReferenceLinks,
  TeamProject,
  TeamProjectReference,
  WebApiTeamRef,
} from './projects';
export type {
  IdentityRef,
  JsonPatchOperation,
  JsonPatchOperationType,
  WorkItem,
  WorkItemCreateType,
  WorkItemExpand,
  WorkItemFieldReference,
  WorkItemQueryResult,
  WorkItemReference,
  WorkItemRelation,
} from './work-items';
export { WORK_ITEM_CREATE_TYPES, WORK_ITEM_LIST_FIELDS } from './work-items';
export type { QueryExpand, QueryHierarchyItem, QueryType } from './queries';
export type {
  TeamFieldValue,
  DateRange,
  TeamMember,
  TeamMemberCapacity,
  NotificationSubscription,
  TeamSetting,
  TeamSettingsIteration,
  IterationWorkItemRelation,
  IterationWorkItems,
  WebApiTeam,
  WorkItemClassificationNode,
  CommentReaction,
  CommentReactionType,
  WorkItemComment,
  WorkItemCommentList,
  WorkItemField,
  WorkItemFieldType,
  WorkItemFieldUsage,
  WorkItemRelationType,
  WorkItemRelationTypeAttributes,
  WorkItemStateColor,
  WorkItemType,
} from './metadata';
