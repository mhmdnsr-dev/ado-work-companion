'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Send } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { contactMessageSchema, type ContactMessageFormValues } from '@core/schemas';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ContactApiError, sendContactMessage } from '@/lib/contact-api';

export function ContactForm() {
  const form = useForm<ContactMessageFormValues>({
    resolver: zodResolver(contactMessageSchema),
    defaultValues: { replyEmail: '', subject: '', message: '', company: '' },
    mode: 'onBlur',
  });
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  async function onSubmit(values: ContactMessageFormValues) {
    try {
      await sendContactMessage({
        ...values,
        idempotencyKey:
          typeof crypto !== 'undefined' && 'randomUUID' in crypto
            ? `contact/${crypto.randomUUID()}`
            : undefined,
      });
      toast.success('Message sent', {
        description: 'Thanks — I’ll get back to you by email.',
      });
      reset({ replyEmail: '', subject: '', message: '', company: '' });
    } catch (error) {
      const description =
        error instanceof ContactApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Could not send your message.';
      toast.error('Message not sent', { description });
    }
  }

  return (
    <form
      className="space-y-4"
      aria-label="Contact the author"
      onSubmit={handleSubmit(onSubmit)}
      noValidate
    >
      <FieldGroup>
        <Field data-invalid={Boolean(errors.replyEmail) || undefined}>
          <FieldLabel htmlFor="help-message-email">Your email</FieldLabel>
          <Input
            id="help-message-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            className="touch-target h-11"
            aria-invalid={Boolean(errors.replyEmail) || undefined}
            aria-describedby="help-message-email-error"
            disabled={isSubmitting}
            {...register('replyEmail')}
          />
          <FieldError id="help-message-email-error" errors={[errors.replyEmail]} />
        </Field>
        <Field data-invalid={Boolean(errors.subject) || undefined}>
          <FieldLabel htmlFor="help-message-subject">Subject</FieldLabel>
          <Input
            id="help-message-subject"
            placeholder="What do you need help with?"
            className="touch-target h-11"
            autoComplete="off"
            aria-invalid={Boolean(errors.subject) || undefined}
            aria-describedby="help-message-subject-error"
            disabled={isSubmitting}
            {...register('subject')}
          />
          <FieldError id="help-message-subject-error" errors={[errors.subject]} />
        </Field>
        <Field data-invalid={Boolean(errors.message) || undefined}>
          <FieldLabel htmlFor="help-message-body">Message</FieldLabel>
          <Textarea
            id="help-message-body"
            rows={4}
            placeholder="Describe your question or issue."
            aria-invalid={Boolean(errors.message) || undefined}
            aria-describedby="help-message-body-error"
            disabled={isSubmitting}
            {...register('message')}
          />
          <FieldError id="help-message-body-error" errors={[errors.message]} />
        </Field>
      </FieldGroup>

      <div className="absolute -left-[10000px] h-px w-px overflow-hidden" aria-hidden>
        <label htmlFor="help-message-company">Company</label>
        <Input
          id="help-message-company"
          tabIndex={-1}
          autoComplete="off"
          {...register('company')}
        />
      </div>

      <Button type="submit" className="touch-target h-11 gap-2" disabled={isSubmitting}>
        {isSubmitting ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : (
          <Send className="size-4" aria-hidden />
        )}
        {isSubmitting ? 'Sending…' : 'Send message'}
      </Button>
    </form>
  );
}
