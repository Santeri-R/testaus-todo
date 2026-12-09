# Unit Test Requirements

This document describes the expected behavior of the application's pure task
functions and localStorage layer. The tests are located in
`yksikkotestit.test.js`.

## Task creation and updates

- **UNIT-TASK-001 — Task creation:** `createTask(payload, now)` returns a new
  task with an ID, creation and update timestamps, and a `completed` value
  determined by the task status.
- **UNIT-TASK-002 — Required topic:** A new task topic must be non-empty after
  trimming whitespace.
- **UNIT-TASK-003 — Default values:** A new task uses Medium priority and To do
  status. An empty description is allowed.
- **UNIT-TASK-004 — Field limits:** The topic is accepted only up to 120
  characters. Leading and trailing whitespace is removed from the topic and
  description.
- **UNIT-TASK-005 — Field editing:** `updateTask(existing, payload, now)` keeps
  the task ID and creation timestamp, updates the changed fields, and returns a
  new object.
- **UNIT-TASK-006 — Status changes:** A task whose status is Done is completed.
  Any status other than Done is incomplete.

## Task status and ordering

- **UNIT-TASK-007 — Status toggle:** `toggleTaskCompletion` reverses the
  completion state without mutating the original task object.
- **UNIT-TASK-008 — Undo state:** When a completed task is undone, it returns to
  To do status if its previous status was Done. If the previous status was not
  Done, it remains that status.
- **UNIT-TASK-009 — Status text:** `statusLabel(status)` returns To do,
  In progress, Blocked, or Done for known statuses. An unknown status is
  returned unchanged.
- **UNIT-TASK-010 — Ordering:** `sortTasks(tasks)` does not mutate the original
  array. Incomplete tasks appear before completed tasks. Within the same
  completion group, High priority comes before Medium and Medium comes before
  Low. Tasks with the same priority are ordered newest first.

## Storage and individual tasks

- **UNIT-TASK-011 — Saving:** `saveTasks(tasks)` serializes the complete task
  list using the `todo_tasks_v1` localStorage key.
- **UNIT-TASK-012 — Loading:** `loadTasks()` returns the saved array. If JSON is
  invalid, storage is missing, or the saved value is not an array, it returns
  an empty array.
- **UNIT-TASK-013 — ID:** `generateId()` returns a pseudo-unique ID prefixed
  with `t_`.

## Security and error handling

- **UNIT-SEC-001 — XSS:** `escapeHtml(value)` converts `&`, `<`, `>`, `"`, and
  `'` into HTML-safe representations before inserting text into the DOM.
- **UNIT-SEC-002 — Storage errors:** Storage or data structure errors must not
  crash the application. Invalid JSON is currently handled as an empty list.

## Other specified features

The following features described in the application specification are not
implemented interfaces in the current application and are therefore outside
the scope of this unit-test file:

- Pagination, virtual scrolling, search, filtering, and additional sorting
- Due dates and due-date-based filtering or sorting
- User authentication, session management, and user-specific visibility
- Server-based synchronization, offline buffering, and retries
- Soft delete, confirmation dialogs, and server error behavior
- Collaboration features, shared tasks, and public tasks
- Attachments and downloadable files
- Recurring tasks and complex scheduling
- Calendar integrations and external service integrations
- Advanced analytics
- Task import and export

These features should be covered by separate E2E or integration requirements
once matching UI and storage interfaces are implemented.
