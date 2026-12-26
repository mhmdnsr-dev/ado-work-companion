# Pull requests on a task

Size: M · Impact: high

## Problem

A task's pull request and branch are only visible on the ADO site. To see whether a review is waiting, a developer leaves the app and searches for it.

## Who it helps

Developers and reviewers.

## Rough scope

- The task screen shows linked pull requests with their status, reviewers' votes and build result, and linked branches by name.
- Tapping one opens it in ADO. Reviewing code stays there.
- A small mark on My Work cards when a pull request needs my attention.

## ADO APIs

The item's `ArtifactLink` relations (already returned with relations), then Git `pullrequests` by ID. New for the app.

## Open questions

- This needs the token to have Code (Read), which today's setup doesn't ask for. Without it, show only the link.
