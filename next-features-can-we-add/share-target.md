# Share target

Size: S · Impact: medium

## Problem

`public/manifest.json` has no `share_target`. Attaching a phone screenshot to a bug means opening the app, finding the item, and picking the file again.

## Who it helps

QA people who capture screenshots on device.

## Rough scope

- A Web Share Target so "Share → ADO Work Companion" from the gallery or another app opens a picker: search or pick a recent work item, then upload the shared images or files as attachments (and optionally add the shared text as a comment).
- Handle the share POST in the service worker or a route, keeping files in memory only until upload.

## ADO APIs

Existing `uploadAttachment` and `attachFileToWorkItem`.

## Open questions

- Share target needs a POST handler that works with `@ducanh2912/next-pwa`; check whether a custom worker is needed.
- iOS doesn't support Web Share Target. Is Android-first acceptable?
