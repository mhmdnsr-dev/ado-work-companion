# Pictures in a comment

Size: M · Impact: medium

## Problem

A picture can be attached to a task, but not placed in a comment. "It looks like this" needs two steps, and the reader has to search the attachments.

## Who it helps

Testers reporting what they see, and developers showing a result.

## Rough scope

- A picture button in the comment box, with the camera or the gallery, and pasting on a computer.
- Show it before sending, and make large photos smaller.
- Add the text and picture together, so a failed upload never sends half a comment.

## ADO APIs

Existing attachment upload and comments. The comment's HTML then names the picture's address. Pictures already in comments show today, through our server.

## Open questions

- Photos can hold a location. Remove it before uploading.
