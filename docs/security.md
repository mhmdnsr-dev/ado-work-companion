# Token and privacy

How the app handles your Personal Access Token (PAT). Back to the [README](../README.md).

## How sign-in works

```
Browser                         Next.js API                      Azure DevOps
   |                                |                                 |
   |  localStorage: org, project,   |                                 |
   |  apiVersion, theme,            |                                 |
   |  patCookieLifetime             |                                 |
   |                                |                                 |
   |  POST /api/config              |                                 |
   |  { pat, cookieLifetime }       |                                 |
   |------------------------------->|  encrypt PAT                    |
   |  Set-Cookie: ado_pat=…         |  (AES-256-GCM, HttpOnly,        |
   |  (Max-Age from lifetime)       |   Max-Age from cookieLifetime)  |
   |<-------------------------------|                                 |
   |                                |                                 |
   |  GET /api/ado/{org}/_apis/…    |                                 |
   |  Cookie: ado_pat               |                                 |
   |------------------------------->|  decrypt PAT from cookie        |
   |                                |-------------------------------->|
   |  JSON                          |<--------------------------------|
   |<-------------------------------|                                 |
   |                                |                                 |
   |  Reset                         |                                 |
   |  clear localStorage + DELETE   |  clear cookie                   |
```

| Data                                                                        | Where                                 | Readable by JS? |
| --------------------------------------------------------------------------- | ------------------------------------- | --------------- |
| Organization, project, API version, theme, PAT cookie lifetime preference   | `localStorage`                        | Yes             |
| PAT                                                                         | HttpOnly cookie `ado_pat` (encrypted) | **No**          |
| Your work, to read offline (off by default, see below)                      | IndexedDB                             | Yes             |
| Timers: organization, project, task number and times, never the task's text | `localStorage`                        | Yes             |
| Connection health (UI banner)                                               | `localStorage`                        | Yes             |

## PAT cookie lifetime

Controls how long **this app** keeps the encrypted `ado_pat` cookie (`Max-Age`) — **not** the expiry of the PAT in the Azure DevOps portal.

| Option  | Cookie Max-Age                            |
| ------- | ----------------------------------------- |
| 7 days  | 7d                                        |
| 14 days | **Default**                               |
| 30 days | 30d                                       |
| 90 days | 90d                                       |
| Forever | ~400 days (practical browser upper bound) |

Preference is stored in `localStorage` so Settings restores your last choice. Saving with an empty PAT field keeps the existing token and refreshes `Max-Age` to the selected lifetime.

## Reset

**Reset** deletes the offline copy, clears connection keys in `localStorage` and expires the `ado_pat` cookie (`DELETE /api/config`). Settings returns to focused connection setup.

> The app does **not** write the PAT into a `.env` file or a server session database. The browser holds the encrypted cookie; the API encrypts and decrypts it with `ADO_SESSION_SECRET`.

## Rate limits

The server limits how many requests one person and one network address can send, with a stricter limit on saving a token and on the contact form.

## What the server accepts

- **Only this app's own pages** can save or delete a token, send the contact form or reach Azure DevOps through the server. Requests made by another website are refused, unless `CORS_ALLOWED_ORIGIN` names it.
- **Only the Azure DevOps requests the app makes** are forwarded, listed in `src/lib/server/ado-allowed.ts`. A token may allow more; the server doesn't pass it on.
- **Answers are data, not pages.** An address under `/api/` can't be opened as a page, and its headers stop anything in it from running.

## Script rules

Each page runs only the app's own script files and the inline scripts it was built with, listed by hash in a Content-Security-Policy tag. `scripts/lock-inline-scripts.mjs` writes it after `next build`. Creating code from text (`eval`) is not allowed outside development.

## Caching

Responses from `/api/` are sent with `no-store`, and the service worker never caches them. It does keep the app's own pages, which hold no work data.

## Offline copy

**Settings › Offline › Keep my work on this device** is off until you turn it on. When on, the app saves what Azure DevOps answered in IndexedDB, so you can read it without a connection:

- your open tasks with their User Stories and comments, tasks you opened, the Inbox, the sprint, and names of teams, people, states and sprints
- never the token, searches, saved queries, reports or attachments

The copy is **not encrypted**: anyone who can use this browser profile can read it. Check that your company allows it, and keep a screen lock on the device.

Each part is deleted 14 days after it was last loaded, the next time the app opens. **Changes waiting to be sent** (hours, states and comments made offline) are kept there too, with who made them. Only that person's token sends them, only while the app is open, and they are deleted once sent. They don't expire, and an expired token or another organization doesn't delete them. Turning the setting off or Reset does, after asking.

The rest is deleted when you turn the setting off, reset the connection, change the organization, or when the app finds your token has expired.
