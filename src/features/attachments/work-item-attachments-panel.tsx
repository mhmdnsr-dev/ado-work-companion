'use client';

import { useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Download, Loader2, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';

import { ADO_MAX_SIMPLE_ATTACHMENT_BYTES, adoQueryKeys } from '@core/constants';
import { listWorkItemAttachments, type WorkItemAttachment } from '@core/domain';
import { WorkItemConflictError, type WorkItem } from '@core/types';
import { useConnection } from '@/components/providers';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

function formatDate(iso?: string): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatBytes(bytes?: number): string {
  if (bytes == null || !Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function triggerBrowserDownload(
  buffer: ArrayBuffer,
  fileName: string,
  contentType?: string,
) {
  const blob = new Blob([buffer], {
    type: contentType || 'application/octet-stream',
  });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = fileName || 'attachment';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}

export function WorkItemAttachmentsPanel({
  item,
  project,
  onChanged,
}: {
  item: WorkItem;
  project: string;
  /** Reloads the item after an upload or removal. */
  onChanged: () => Promise<void>;
}) {
  const { api, settings } = useConnection();
  const organization = settings.organization;
  const workItemId = item.id ?? 0;
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [comment, setComment] = useState('');
  const [uploading, setUploading] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [removingIndex, setRemovingIndex] = useState<number | null>(null);
  const [confirming, setConfirming] = useState<WorkItemAttachment | null>(null);

  const attachments = useMemo(
    () => listWorkItemAttachments(item.relations),
    [item.relations],
  );

  async function invalidate() {
    await queryClient.invalidateQueries({
      queryKey: adoQueryKeys.attachments.workItem(organization, project, workItemId),
    });
    await onChanged();
  }

  async function onUpload(fileList: FileList | null) {
    if (!api || !fileList?.length) return;
    const file = fileList[0];
    if (!file) return;

    if (file.size > ADO_MAX_SIMPLE_ATTACHMENT_BYTES) {
      toast.error(
        `File is larger than ${Math.floor(ADO_MAX_SIMPLE_ATTACHMENT_BYTES / (1024 * 1024))} MB.`,
      );
      return;
    }

    setUploading(true);
    try {
      await api.attachFileToWorkItem({
        workItemId,
        fileName: file.name,
        content: file,
        comment: comment.trim() || undefined,
        project,
      });
      setComment('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      toast.success(`Attached ${file.name}`);
      await invalidate();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not upload attachment');
    } finally {
      setUploading(false);
    }
  }

  async function onDownload(attachment: WorkItemAttachment) {
    if (!api || !attachment.attachmentId) {
      toast.error('This attachment cannot be downloaded (missing id).');
      return;
    }
    setDownloadingId(attachment.attachmentId);
    try {
      const result = await api.downloadAttachment({
        id: attachment.attachmentId,
        fileName: attachment.name,
        project,
      });
      triggerBrowserDownload(
        result.data.buffer,
        attachment.name,
        result.data.contentType,
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Could not download attachment',
      );
    } finally {
      setDownloadingId(null);
    }
  }

  async function onRemove(attachment: WorkItemAttachment) {
    if (!api) return;
    setConfirming(null);
    setRemovingIndex(attachment.relationIndex);
    try {
      // ADO removes links by position, so check that the list hasn't moved.
      await api.updateWorkItemFrom({
        base: item,
        project,
        operations: [{ op: 'remove', path: `/relations/${attachment.relationIndex}` }],
      });
      toast.success('Attachment removed');
      await invalidate();
    } catch (error) {
      if (error instanceof WorkItemConflictError) await invalidate();
      toast.error(error instanceof Error ? error.message : 'Could not remove attachment');
    } finally {
      setRemovingIndex(null);
    }
  }

  return (
    <section aria-label="Attachments" className="space-y-3">
      <div className="space-y-3">
        <div className="space-y-2">
          <Label htmlFor={`wi-attachment-comment-${workItemId}`}>Note, optional</Label>
          <Textarea
            id={`wi-attachment-comment-${workItemId}`}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            rows={2}
            placeholder="What is this file?"
          />
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Input
            ref={fileInputRef}
            type="file"
            className="hidden"
            disabled={uploading}
            onChange={(event) => void onUpload(event.target.files)}
            aria-label="Choose file to upload"
          />
          <Button
            type="button"
            variant="secondary"
            className="h-11 w-full gap-2"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
          >
            {uploading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Upload className="size-4" />
            )}
            {uploading ? 'Uploading…' : 'Attach file'}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Max {Math.floor(ADO_MAX_SIMPLE_ATTACHMENT_BYTES / (1024 * 1024))} MB per file.
        </p>
      </div>

      {attachments.length === 0 ? null : (
        <ul className="space-y-2">
          {attachments.map((attachment) => {
            const downloading =
              downloadingId !== null && downloadingId === attachment.attachmentId;
            const removing = removingIndex === attachment.relationIndex;
            return (
              <li
                key={`${attachment.relationIndex}-${attachment.url}`}
                className="rounded-md border border-border px-3 py-3"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <p className="truncate text-sm font-medium">{attachment.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {[
                        formatBytes(attachment.size),
                        attachment.createdDate
                          ? formatDate(attachment.createdDate)
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    {attachment.comment ? (
                      <p className="text-sm text-muted-foreground">
                        {attachment.comment}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="touch-target h-11 gap-2"
                      disabled={!attachment.attachmentId || downloading || removing}
                      onClick={() => void onDownload(attachment)}
                    >
                      {downloading ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Download className="size-4" />
                      )}
                      Download
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="touch-target h-11 gap-2 text-destructive hover:text-destructive"
                      disabled={removing || downloading}
                      onClick={() => setConfirming(attachment)}
                    >
                      {removing ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Trash2 className="size-4" />
                      )}
                      Remove
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <ConfirmDialog
        open={confirming !== null}
        onOpenChange={(open) => !open && setConfirming(null)}
        title="Remove this attachment?"
        description={`${confirming?.name ?? ''} will be taken off this work item.`}
        cancelLabel="Cancel"
        confirmLabel="Remove"
        onConfirm={() => confirming && void onRemove(confirming)}
      />
    </section>
  );
}
