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

| Data                                                                      | Where                                 | Readable by JS? |
| ------------------------------------------------------------------------- | ------------------------------------- | --------------- |
| Organization, project, API version, theme, PAT cookie lifetime preference | `localStorage`                        | Yes             |
| PAT                                                                       | HttpOnly cookie `ado_pat` (encrypted) | **No**          |
| Connection health (UI banner)                                             | `localStorage`                        | Yes             |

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

**Reset** clears connection keys in `localStorage` and expires the `ado_pat` cookie (`DELETE /api/config`). Settings returns to focused connection setup.

> The app does **not** write the PAT into a `.env` file or a server session database. The browser holds the encrypted cookie; the API encrypts and decrypts it with `ADO_SESSION_SECRET`.

## Rate limits

The server limits how often one address can call it, so a leaked link or a broken script can't use up your Azure DevOps quota. Requests to `/api/` are never stored by the service worker.
