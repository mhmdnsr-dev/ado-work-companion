# Next features we can add

Ideas for features after the redesign roadmap in `DESIGN.md`. Use one file per idea (`<idea-name>.md`) with a short note on the problem, who it helps, and a rough scope.

When an idea is picked up, start a `feat/<name>` branch and move the working notes to `.agents/features/<name>.md`.

The order is a suggestion: small, useful things for the daily work first, then the big ones that need decisions or a server.

## Next

| Idea                                                          | Size | Impact | Summary                                                         |
| ------------------------------------------------------------- | ---- | ------ | --------------------------------------------------------------- |
| [Pull requests on a task](pull-requests-on-a-task.md)         | M    | high   | Review and build status on the task screen                      |
| [My Work in several projects](my-work-in-several-projects.md) | M    | high   | All my tasks and hours together, whatever their project         |
| [Copy a branch name](copy-branch-name.md)                     | S    | medium | From a task’s number and title, in your own pattern             |
| [Drag and drop on the board](board-drag-and-drop.md)          | M    | medium | Drag a card to another column. Computers first                  |
| [AI chat assistant](ai-chat-assistant.md)                     | L    | high   | Ask about your work in plain language, and confirm every change |

## Later

| Idea                                                    | Size | Impact | Summary                                                                    |
| ------------------------------------------------------- | ---- | ------ | -------------------------------------------------------------------------- |
| [Native mobile app](native-mobile-app.md)               | XL   | high   | Expo app reusing `src/core`, with widgets, share extension and biometrics  |
| [Fields a state needs](fields-a-state-needs.md)         | M    | medium | Ask for a missing field instead of only showing the refusal                |
| [Pictures in a comment](pictures-in-comments.md)        | M    | medium | Camera, gallery or paste, inside the text                                  |
| [Edit more fields](edit-more-fields.md)                 | M    | medium | Acceptance criteria, repro steps, tag suggestions, and a team's own fields |
| [Microsoft sign-in](microsoft-sign-in.md)               | L    | high   | Sign in with a work account instead of a token                             |
| [Sprint capacity for a team](sprint-capacity.md)        | M    | medium | Everyone's remaining hours against their time left                         |
| [Ask for a review](ask-for-review.md)                   | S    | medium | Move a task and mention the reviewer in one step                           |
| [Templates on every device](shared-templates.md)        | M    | low    | Keep task templates in Azure DevOps so a team can share them               |
| [Unread count on the app icon](unread-count-on-icon.md) | S    | medium | New mentions, without opening the app. Best with push notifications        |
| [Share target](share-target.md)                         | S    | medium | Share phone screenshots straight to an item (Android)                      |

## Someday

| Idea                                            | Size | Impact | Summary                                                           |
| ----------------------------------------------- | ---- | ------ | ----------------------------------------------------------------- |
| [Team columns on the board](team-columns.md)    | M    | medium | Use the team's own taskboard columns                              |
| [User Story board](story-board.md)              | M    | medium | Follow User Stories instead of tasks                              |
| [Team board for leads](team-board-for-leads.md) | M    | medium | Who is stuck and who has room. Needs sprint capacity first        |
| [Push notifications](push-notifications.md)     | L    | medium | Mentions, assignments and comments. Needs stored data on a server |

The AI assistant and the native app were marked top priority on 2026-10-29. The assistant can ship on the web first, and the native app would reuse its `/api/chat` endpoint. Native would also cover parts of the share target and push notification ideas on iOS.

## Shipped

- My own quick replies (2026-12), in Settings and kept on the device. Saving one is in the menu of a sent comment, not while writing. A reply can't name a person; tap the name first.
- Edit or delete my comment (2026-12): the ⋯ on my own comments. One with a table, a picture or other formatting opens in Azure DevOps to edit. Not covered: editing without a connection.
- Fewer requests (2026-12): a save shows at once, and reloads only what it can affect. Opening a screen still asks as much as before.
- Back button like a phone app (2026-12): Back closes what opened last, then goes to My Work, then leaves the app. On computers every page stays a step.
- Task timer (2026-12): start and stop on a task, then check and log. Not covered: a reminder while the app is closed.
- What changed since you last looked (2026-12): on my own tasks in My Work. Not covered: tasks that left my list, because they were closed or given to someone else.
- Working offline (2026-12): read tasks, comments and the sprint; hours, states and comments are sent later. Off by default. Not covered: files, new items, and sending in the background.
- Weekly summary (2026-12): this week or last, hours by day and User Story, and a report to edit, copy or share. Ticks to leave things out were dropped: the text can be edited.
- Task templates (2026-12), kept on the device. Filling up to a total number of hours was left out; it shows whether the tasks fit in your time instead.
- Changing several items at once (2026-12), with a visible Select button instead of press and hold.
- Working days in Settings (2026-12), from Azure DevOps until changed. Days off come from Azure DevOps, and you tap your own on the sprint's calendar in Sprint > Progress.
- Reply from the Inbox (2026-12).
- Follow and unfollow (2026-12), the same follow as on the Azure DevOps site.
- My sprint capacity (2026-12), as "Your hours" in Sprint > Progress.
- Pinned items and opened items (2026-12), at the top of Search. Kept on the device.
- Standup summary (2026-12): last active day, today and blocked, as text to copy or share.
- Nudges for stuck work (2026-12): blocked, no hours left, or quiet for 4 days. Due dates and a blocked setting per team were left out.
- Sprint board (2026-12), in the Sprint tab. Moving is a sheet, not dragging.
- Quick add (2026-12): tasks on a User Story, one after another.
- App icon shortcuts (2026-12): Log time, New task, Sprint board, My Work.
- Swipe actions on rows (2026-12, My Work redesign). A swipe opens the state or log time sheet instead of changing the state directly.
- Today timesheet (2026-12, My Work redesign).
