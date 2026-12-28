/**
 * Teams, iterations, classification nodes, and work item comments.
 * @see https://learn.microsoft.com/en-us/rest/api/azure/devops/core/teams?view=azure-devops-rest-7.2
 * @see https://learn.microsoft.com/en-us/rest/api/azure/devops/work/iterations/list?view=azure-devops-rest-7.2
 * @see https://learn.microsoft.com/en-us/rest/api/azure/devops/wit/comments?view=azure-devops-rest-7.2
 */

import type { ReferenceLinks } from './projects';
import type { IdentityRef } from './work-items';

export interface WebApiTeam {
  id: string;
  name: string;
  url?: string;
  description?: string;
  identityUrl?: string;
  projectName?: string;
  projectId?: string;
}

export interface TeamMember {
  isTeamAdmin?: boolean;
  identity?: IdentityRef;
}

export interface TeamSettingsIterationAttributes {
  startDate?: string | null;
  finishDate?: string | null;
  timeFrame?: 'past' | 'current' | 'future' | string;
}

export interface TeamSettingsIteration {
  id: string;
  name: string;
  path?: string;
  url?: string;
  attributes?: TeamSettingsIterationAttributes;
}

export interface TeamFieldValue {
  value: string;
  includeChildren?: boolean;
}

export interface TeamSetting {
  backlogIteration?: TeamSettingsIteration;
  defaultIteration?: TeamSettingsIteration;
  teamFieldValues?: TeamFieldValue[];
  /** Lowercase English day names. */
  workingDays?: string[];
}

/** Whole days, both ends included. */
export interface DateRange {
  start?: string;
  end?: string;
}

/** One of a person's notification settings. Only the parts the app reads. */
export interface NotificationSubscription {
  id: string;
  filter?: { type?: string; artifactType?: string; artifactId?: string };
}

export interface TeamMemberCapacity {
  teamMember?: IdentityRef;
  activities?: Array<{ name?: string; capacityPerDay?: number }>;
  daysOff?: DateRange[];
}

export interface IterationWorkItemRelation {
  rel?: string | null;
  source?: { id?: number; url?: string } | null;
  target?: { id?: number; url?: string } | null;
}

export interface IterationWorkItems {
  workItemRelations?: IterationWorkItemRelation[];
  url?: string;
}

export interface WorkItemClassificationNode {
  id?: number;
  identifier?: string;
  name?: string;
  structureType?: 'area' | 'iteration' | string;
  hasChildren?: boolean;
  children?: WorkItemClassificationNode[];
  path?: string;
  url?: string;
  attributes?: Record<string, unknown>;
}

export interface WorkItemStateColor {
  name: string;
  color?: string;
  category?: string;
}

export interface WorkItemType {
  name: string;
  referenceName?: string;
  description?: string;
  color?: string;
  icon?: { id?: string; url?: string };
  isDisabled?: boolean;
  /** Returned by the list endpoint: each state's colour and category. */
  states?: WorkItemStateColor[];
  /** The fields this type has. */
  fields?: { referenceName?: string }[];
  url?: string;
}

export type CommentReactionType =
  'like' | 'dislike' | 'heart' | 'hooray' | 'smile' | 'confused';

export interface CommentReaction {
  type?: CommentReactionType;
  count?: number;
  isCurrentUserEngaged?: boolean;
  commentId?: number;
}

export interface WorkItemComment {
  id?: number;
  workItemId?: number;
  /** 1 until it is edited. */
  version?: number;
  text?: string;
  /** "html" or "markdown", for `text`. */
  format?: string;
  /** HTML, whatever format the comment was written in. */
  renderedText?: string;
  createdDate?: string;
  modifiedDate?: string;
  createdBy?: IdentityRef;
  modifiedBy?: IdentityRef;
  isDeleted?: boolean;
  /** Left out when nobody reacted. */
  reactions?: CommentReaction[];
  url?: string;
  mentions?: Array<{
    artifactId?: string;
    artifactType?: string;
    targetId?: string;
  }>;
}

export interface WorkItemCommentList {
  totalCount?: number;
  count?: number;
  comments?: WorkItemComment[];
  /** Some responses use value instead of comments. */
  value?: WorkItemComment[];
  _links?: ReferenceLinks;
}

/**
 * Work item relation type (link type) definition.
 * @see https://learn.microsoft.com/en-us/rest/api/azure/devops/wit/work-item-relation-types/list
 */
export interface WorkItemRelationTypeAttributes {
  usage?: string;
  editable?: boolean;
  enabled?: boolean;
  acyclic?: boolean;
  directional?: boolean;
  singleTarget?: boolean;
  topology?: string;
  isForward?: boolean;
  oppositeEndReferenceName?: string;
}

export interface WorkItemRelationType {
  referenceName: string;
  name: string;
  url?: string;
  attributes?: WorkItemRelationTypeAttributes;
}

/**
 * Work item field definition (org/project fields catalog).
 * @see https://learn.microsoft.com/en-us/rest/api/azure/devops/wit/fields/list?view=azure-devops-rest-7.2
 */
export type WorkItemFieldType =
  | 'string'
  | 'integer'
  | 'dateTime'
  | 'plainText'
  | 'html'
  | 'treePath'
  | 'history'
  | 'double'
  | 'guid'
  | 'boolean'
  | 'identity'
  | 'picklistString'
  | 'picklistInteger'
  | 'picklistDouble'
  | string;

export type WorkItemFieldUsage =
  'none' | 'workItem' | 'workItemLink' | 'tree' | 'workItemTypeExtension' | string;

export interface WorkItemField {
  name: string;
  referenceName: string;
  description?: string;
  type?: WorkItemFieldType;
  usage?: WorkItemFieldUsage;
  readOnly?: boolean;
  canSortBy?: boolean;
  isQueryable?: boolean;
  isIdentity?: boolean;
  isPicklist?: boolean;
  isPicklistSuggested?: boolean;
  isDeleted?: boolean;
  url?: string;
  _links?: ReferenceLinks;
}
