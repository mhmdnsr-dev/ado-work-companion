# Microsoft sign-in

Size: L · Impact: high

## Problem

Creating a token is the hardest part of setup, tokens expire, and some organizations don't allow them.

## Who it helps

Every new person, and organizations with strict security rules.

## Rough scope

- Sign in with a Microsoft Entra ID work account instead of pasting a token. Keep the token as the other option.
- Refresh the session quietly, with the same kind of encrypted, HttpOnly cookie as today.

## ADO APIs

The same REST calls with an OAuth bearer token, using delegated Azure DevOps permissions.

## Open questions

- It needs an app registration, and many organizations require an administrator to approve it.
- Refresh tokens are longer than today's token. Check that they fit in a cookie before starting.
