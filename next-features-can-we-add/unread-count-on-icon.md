# Unread count on the app icon

Size: S · Impact: medium

## Problem

New mentions only show once the app is open.

## Who it helps

People who installed the app.

## Rough scope

- Show the Inbox count on the app icon with the Badging API, and clear it when they are read.
- Without push notifications the count only changes while the app is open, so it shows what was unread when it was closed.

## ADO APIs

None.

## Open questions

- Is a count that can be out of date useful, or should this wait for push notifications?
- iPhones ask for notification permission before they show a badge. Is that worth asking for?
