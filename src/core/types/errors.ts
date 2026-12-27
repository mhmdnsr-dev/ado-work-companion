/**
 * Normalized Azure DevOps / transport errors for UI recovery flows.
 */
export type AdoErrorKind =
  'http' | 'network' | 'timeout' | 'abort' | 'parse' | 'validation' | 'unknown';

export interface AdoErrorPayload {
  message?: string;
  typeKey?: string;
  errorCode?: number;
  eventId?: number;
  /** Present on many ADO error envelopes. */
  innerException?: unknown;
}

/** Someone else changed the same fields after the person opened the item. */
export class WorkItemConflictError extends Error {
  constructor(readonly fields: readonly string[]) {
    super('Someone else changed this work item while you had it open.');
    this.name = 'WorkItemConflictError';
  }
}

export class AdoClientError extends Error {
  readonly kind: AdoErrorKind;
  readonly statusCode: number | null;
  readonly requestId: string | null;
  readonly ado: AdoErrorPayload | null;
  readonly suggestions: readonly string[];
  readonly retryable: boolean;

  constructor(params: {
    message: string;
    kind: AdoErrorKind;
    statusCode?: number | null;
    requestId?: string | null;
    ado?: AdoErrorPayload | null;
    suggestions?: readonly string[];
    retryable?: boolean;
    cause?: unknown;
  }) {
    super(
      params.message,
      params.cause !== undefined ? { cause: params.cause } : undefined,
    );
    this.name = 'AdoClientError';
    this.kind = params.kind;
    this.statusCode = params.statusCode ?? null;
    this.requestId = params.requestId ?? null;
    this.ado = params.ado ?? null;
    this.suggestions = params.suggestions ?? [];
    this.retryable = params.retryable ?? false;
  }
}

/** ADO answers a failed `test /rev` with 412 (409 on some versions). */
export function isRevisionMismatch(error: unknown): boolean {
  return (
    error instanceof AdoClientError &&
    (error.statusCode === 412 ||
      error.statusCode === 409 ||
      /RevisionMismatch|TF26071/i.test(`${error.ado?.typeKey ?? ''} ${error.message}`))
  );
}
