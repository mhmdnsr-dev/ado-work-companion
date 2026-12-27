# Back button like a phone app

Size: M · Impact: high

## Problem

On a phone, Back doesn't do what people expect from an app:

- Every tap on a tab adds a step, so leaving the app from My Work takes several presses.
- Small sheets, such as Log time and Move to, aren't in the history. Back changes the page behind them or closes the app, and typed text can be lost.

## Who it helps

Everyone on a phone, most of all on Android. iPhones have no system Back button, only the swipe from the edge.

## Rough scope

| Where you are                    | Back does                 |
| -------------------------------- | ------------------------- |
| A small sheet is open            | Closes the sheet          |
| An item opened from another item | Goes to the previous item |
| The first item                   | Closes it                 |
| Inbox, Search or Sprint          | Goes to My Work           |
| My Work                          | Leaves the app            |

The two rows about items are done (`useOpenItem`). Start with the sheets, then the tabs.

- **The browser's history is the only source.** A second list in React can disagree with it after a reload, Forward or a swipe back.
- **Leave the app by adding fewer steps.** A web app can't close itself; the phone does that when no step is left. So going from tab to tab replaces the step instead of adding one.
- **No "press Back again to exit".** It means trapping the button, and browsers can block that.

## ADO APIs

None.

## Open questions

- Menu pages (Queries, Settings, Help): back to My Work, or to the page before?
- A sheet with typed text: ask before closing it, or keep the text for next time?
- On a computer, should tabs still add steps, as people expect from a website?
- Needs a real Android phone and an iPhone: a simulated browser doesn't show how the installed app closes.
