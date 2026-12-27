import { describe, expect, it } from 'vitest';

import { adoConnectionSchema, adoPersistedSettingsSchema } from './config';
import { contactMessageSchema } from './contact';

/** The first message for each field, as the forms show it. */
function messages(result: {
  error?: { issues: { path: PropertyKey[]; message: string }[] };
}) {
  const shown: Record<string, string> = {};
  for (const { path, message } of result.error?.issues ?? [])
    shown[String(path[0])] ??= message;
  return shown;
}

const connection = {
  organization: ' contoso ',
  project: '',
  apiVersion: '7.1',
  pat: '',
  patCookieLifetime: '30d',
};

describe('form messages', () => {
  it('names what is wrong with a connection', () => {
    expect(
      messages(
        adoConnectionSchema.safeParse({
          ...connection,
          organization: ' ',
          apiVersion: '',
        }),
      ),
    ).toEqual({
      organization: 'Organization is required',
      apiVersion: 'API version is required',
    });
    expect(
      messages(adoConnectionSchema.safeParse({ ...connection, organization: 'a b' })),
    ).toEqual({ organization: 'Invalid organization name' });
  });

  it('trims the organization', () => {
    expect(adoConnectionSchema.parse(connection).organization).toBe('contoso');
  });

  it('names what is wrong with a message', () => {
    expect(
      messages(
        contactMessageSchema.safeParse({ replyEmail: '', subject: '', message: ' ' }),
      ),
    ).toEqual({
      replyEmail: 'Email is required',
      subject: 'Subject is required',
      message: 'Message is required',
    });
    expect(
      messages(
        contactMessageSchema.safeParse({
          replyEmail: 'nope',
          subject: 'x'.repeat(201),
          message: 'Hi',
        }),
      ),
    ).toEqual({
      replyEmail: 'Enter a valid email address',
      subject: 'Subject must be at most 200 characters',
    });
  });
});

it('fills in settings that were never saved', () => {
  expect(adoPersistedSettingsSchema.parse({ organization: 'contoso' })).toMatchObject({
    theme: 'system',
    patCookieLifetime: expect.any(String),
    apiVersion: expect.any(String),
  });
});
