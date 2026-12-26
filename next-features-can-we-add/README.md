# Next features we can add

Ideas for features after the redesign roadmap in `DESIGN.md`. Use one file per idea (`<idea-name>.md`) with a short note on the problem, who it helps, and a rough scope.

When an idea is picked up, start a `feat/<name>` branch and move the working notes to `.agents/features/<name>.md`.

The order is a suggestion: small, useful things for the daily work first, then the big ones that need decisions or a server.

## Next

| Idea                                                  | Size | Impact | Summary                                                                          |
| ----------------------------------------------------- | ---- | ------ | -------------------------------------------------------------------------------- |
| [Standup summary](standup-summary.md)                 | M    | medium | Yesterday and today from my activity, ready to paste. Reuses the timesheet logic |
| [Blocked and overdue nudges](nudges.md)               | S    | medium | Point out stuck work on the card, with the action beside it                      |
| [Pinned items and recents](pinned-items.md)           | S    | medium | Get back to the same few items without searching                                 |
| [Pull requests on a task](pull-requests-on-a-task.md) | M    | high   | Review and build status on the task screen                                       |
| [AI chat assistant](ai-chat-assistant.md)             | L    | high   | Ask about your work in plain language, and confirm every change                  |

## Later

| Idea                                                    | Size | Impact | Summary                                                                   |
| ------------------------------------------------------- | ---- | ------ | ------------------------------------------------------------------------- |
| [Native mobile app](native-mobile-app.md)               | XL   | high   | Expo app reusing `src/core`, with widgets, share extension and biometrics |
| [Microsoft sign-in](microsoft-sign-in.md)               | L    | high   | Sign in with a work account instead of a token                            |
| [Offline update queue](offline-update-queue.md)         | L    | high   | Read saved items offline and queue edits until back online                |
| [Sprint capacity](sprint-capacity.md)                   | M    | medium | My remaining hours against the time left in the sprint                    |
| [Sprint task templates](sprint-task-templates.md)       | M    | medium | Create my recurring sprint tasks from a saved template                    |
| [Change several items at once](change-several-items.md) | M    | medium | Move, reassign or change the sprint of a selection                        |
| [Share target](share-target.md)                         | S    | medium | Share phone screenshots straight to an item (Android)                     |

## Someday

| Idea                                            | Size | Impact | Summary                                                           |
| ----------------------------------------------- | ---- | ------ | ----------------------------------------------------------------- |
| [Team columns on the board](team-columns.md)    | M    | medium | Use the team's own taskboard columns                              |
| [User Story board](story-board.md)              | M    | medium | Follow User Stories instead of tasks                              |
| [Team board for leads](team-board-for-leads.md) | M    | medium | Who is stuck and who has room. Needs sprint capacity first        |
| [Push notifications](push-notifications.md)     | L    | medium | Mentions, assignments and comments. Needs stored data on a server |

The AI assistant and the native app were marked top priority on 2026-10-29. The assistant can ship on the web first, and the native app would reuse its `/api/chat` endpoint. Native would also cover parts of the share target and push notification ideas on iOS.

## Shipped

- Sprint board (2026-12), in the Sprint tab. Moving is a sheet, not dragging.
- Quick add (2026-12): tasks on a User Story, one after another.
- App icon shortcuts (2026-12): Log time, New task, Sprint board, My Work.
- Swipe actions on rows (2026-12, My Work redesign). A swipe opens the state or log time sheet instead of changing the state directly.
- Today timesheet (2026-12, My Work redesign).
