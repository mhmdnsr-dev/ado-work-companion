# My Work in several projects

Size: M · Impact: high

## Problem

The app shows one project at a time. Someone with tasks in two projects has to change the project in Settings to see the rest, and a task there is easy to forget. The hours of the day are split as well.

On dev.azure.com, "Assigned to me" on the organization's page lists every project.

## Who it helps

People who work in more than one project of the same organization.

## Rough scope

- Choose which projects count as mine in Settings. One project stays the default and changes nothing.
- My Work, Hours today, Standup, My week and the Inbox cover all of them. A row names its project only when there is more than one.
- Sprint, Queries and new items stay on one project, with a quick way to change it.

## ADO APIs

Existing. The project is optional in the `wiql` address, but that this returns items from all projects, with `@Me`, still needs a test call. Saves already take the project of each item.

## Open questions

- States, types and sprints differ per project, and each one adds requests. How many projects at most?
- What is kept on the device, such as pinned and seen items, is stored per project today.
