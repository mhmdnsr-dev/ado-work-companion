import type { WorkItemRelation } from '../types/work-items';

/** Parse an attachment GUID from an ADO attachment URL. */
export function parseAttachmentIdFromUrl(url?: string): string | null {
  if (!url) return null;
  const match = url.match(/\/attachments\/([0-9a-fA-F-]{36})(?:\?|$)/i);
  return match?.[1] ?? null;
}

export interface WorkItemAttachment {
  relationIndex: number;
  attachmentId: string | null;
  url: string;
  name: string;
  comment?: string;
  size?: number;
  createdDate?: string;
}

/** Lists AttachedFile relations from a work item. */
export function listWorkItemAttachments(
  relations: WorkItemRelation[] | undefined,
): WorkItemAttachment[] {
  if (!relations?.length) return [];

  const out: WorkItemAttachment[] = [];
  relations.forEach((relation, index) => {
    if (relation.rel !== 'AttachedFile' || !relation.url) return;
    const attributes = relation.attributes ?? {};
    const name =
      (typeof attributes.name === 'string' && attributes.name.trim()) || 'Attachment';
    const comment =
      typeof attributes.comment === 'string' ? attributes.comment : undefined;
    const size =
      typeof attributes.resourceSize === 'number' ? attributes.resourceSize : undefined;
    const createdDate =
      typeof attributes.resourceCreatedDate === 'string'
        ? attributes.resourceCreatedDate
        : typeof attributes.authorizedDate === 'string'
          ? attributes.authorizedDate
          : undefined;

    out.push({
      relationIndex: index,
      attachmentId: parseAttachmentIdFromUrl(relation.url),
      url: relation.url,
      name,
      comment,
      size,
      createdDate,
    });
  });

  return out;
}
