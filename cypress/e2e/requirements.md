# E2E Requirements

These requirements describe behavior available in the current app. Future
Cypress tests can refer to the IDs below. Start each independent scenario with
clean browser storage unless the requirement specifically checks persistence.

## Page and initial state

- **E2E-APP-001 — Load the app:** Visiting `/` displays the app heading, task form,
  and task list.
- **E2E-APP-002 — Show the empty state:** With no saved tasks, the list contains no
  task cards and the “No tasks yet” message is visible.

## Create and edit tasks

- **E2E-TASK-001 — Create a task:** A task can be created with a topic, priority,
  status, and optional description. The topic is required and limited to 120
  characters. Leading and trailing whitespace is removed from the topic and
  description when saved.
- **E2E-TASK-002 — Apply defaults:** A new task defaults to Medium priority and To
  do status. An empty description is allowed.
- **E2E-TASK-002A — Empty optional description:** The description field is not
  required, and a task can be created with an empty description displayed as
  blank.
- **E2E-TASK-003 — Display task details:** A saved task displays its topic,
  description, human-readable priority, and human-readable status.
- **E2E-TASK-004 — Edit a task:** Selecting Edit loads the task's current values
  into the form. Saving changes updates that task without adding another card
  and returns the form to Create Task mode.
- **E2E-TASK-005 — Reset the form:** Selecting Reset clears the current form and
  returns it to Create Task mode with the default priority and status. Resetting
  while editing does not change the saved task.

## Completion and deletion

- **E2E-TASK-006 — Complete a task:** Selecting Complete marks the task visually
  complete, changes its status to Done, and changes the action to Undo.
  Creating a task with Done status also displays it as complete.
- **E2E-TASK-007 — Undo completion:** Selecting Undo on a completed task restores
  it to incomplete; when its status is Done, the status returns to To do.
- **E2E-TASK-008 — Confirm deletion:** Selecting Delete prompts for confirmation.
  Confirming removes the task; if it was the last task, the empty-state message
  appears.
- **E2E-TASK-009 — Cancel deletion:** Dismissing the Delete confirmation leaves the
  task unchanged in the list.
- **E2E-TASK-009A — Delete only one task:** Confirming deletion removes only the
  selected task and leaves the remaining tasks visible.
- **E2E-TASK-009B — Bulk deletion:** Multiple tasks can be deleted sequentially;
  each confirmed deletion removes that task and the empty state appears after
  the final task is removed.

## Ordering and persistence

- **E2E-TASK-010 — Sort tasks:** In the list, incomplete tasks appear before
  completed tasks. Within each group, higher priorities appear first
  (High, Medium, Low); tasks with the same completion and priority are ordered
  newest first.
- **E2E-TASK-011 — Persist tasks:** Created or edited tasks remain available after
  reloading the page in the same browser. Deletions also remain in effect after
  reloading.
- **E2E-TASK-012 — Filter by priority:** Selecting Low, Medium, or High shows
  only tasks with that priority. Selecting the active priority again or using
  the “Poista suodatus” button clears the filter and shows all tasks. An empty
  result displays a priority-specific message.

## Server endpoints

- **E2E-SYS-001 — Health endpoint:** `GET /health` responds with JSON containing
  `"status": "ok"`.
- **E2E-SYS-002 — Version endpoint:** `GET /version` responds with JSON containing
  the app's `name` and `version`.
