import * as z from '../zod';

export const CONTACT_SUBJECT_MAX = 200;
export const CONTACT_MESSAGE_MAX = 5000;

/**
 * Contact / “Message me” form payload.
 * `company` is a honeypot — humans leave it blank; non-empty values are
 * accepted by Zod so the API can return a fake success without sending mail.
 */
export const contactMessageSchema = z.object({
  replyEmail: z
    .string()
    .check(
      z.trim(),
      z.minLength(1, 'Email is required'),
      z.email('Enter a valid email address'),
      z.maxLength(254, 'Email is too long'),
    ),
  subject: z
    .string()
    .check(
      z.trim(),
      z.minLength(1, 'Subject is required'),
      z.maxLength(
        CONTACT_SUBJECT_MAX,
        `Subject must be at most ${CONTACT_SUBJECT_MAX} characters`,
      ),
    ),
  message: z
    .string()
    .check(
      z.trim(),
      z.minLength(1, 'Message is required'),
      z.maxLength(
        CONTACT_MESSAGE_MAX,
        `Message must be at most ${CONTACT_MESSAGE_MAX} characters`,
      ),
    ),
  /** Honeypot — leave blank. */
  company: z.optional(z.string().check(z.maxLength(200))),
  /** Optional client idempotency key for Resend. */
  idempotencyKey: z.optional(z.string().check(z.trim(), z.maxLength(256))),
});

export type ContactMessageFormValues = z.infer<typeof contactMessageSchema>;

/** Successful /api/contact response. */
export const contactSuccessSchema = z.object({
  ok: z.literal(true),
  id: z.optional(z.string()),
});

export type ContactSuccess = z.infer<typeof contactSuccessSchema>;
