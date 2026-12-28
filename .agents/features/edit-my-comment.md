# edit-my-comment

Branch: feat/edit-my-comment · Started: 2026-12-28 · Status: shipped (2026-12-28, #185, into development)

## Goal

Fix or remove a comment after its Undo message is gone, without opening dev.azure.com.

## Decisions (with why)

- **A ⋯ menu on my own comments only**, beside the smiley. Swiping a bubble can't be seen, and pressing and holding selects text.
- **Edit is a sheet with the same comment box**, not the box at the bottom of the screen. That one may hold an unsent comment, and which of the two is being written must never be in doubt.
- **Edit only what goes back unchanged.** `commentToText` reads text, line breaks and mentions. Anything else (a table, a picture, a link, bold text, an unknown code) gives "Edit in Azure DevOps" instead. Two mentioned people with the same name do too, because text can't tell them apart.
- **Markdown comments are edited as Markdown** and saved with `format=markdown`, so nothing in them is lost. The request requires the format.
- **Edit offers Undo, Delete asks first**, as everywhere. Undo of an edit saves the exact text from before.
- **"Edited" comes from the comment's version**, which starts at 1.
- **Edits don't wait offline.** Only new comments do. A failed save keeps the sheet and its text.
- The writing part of `useCommentDraft` moved to `useMentionText`, shared by both.
- The server's list of allowed requests (`ado-allowed.ts`) got `PATCH` on a comment.

## Open questions

- Does Azure DevOps notify a person who is mentioned for the first time in an edit? Its documentation doesn't say. To be tried on a real project.
- Does anything besides an edit raise a comment's version? If so, "edited" would show too often.

## Verification evidence (2026-12-28)

- `comment-edit.test.ts`, `ado-allowed.test.ts`, `e2e/my-comment.spec.ts`, and the edit in `e2e/request-count.spec.ts` (at most 5 requests).
- Looked at 360px in light, dark and 200% text.
- Not done: a real project, a real phone.
