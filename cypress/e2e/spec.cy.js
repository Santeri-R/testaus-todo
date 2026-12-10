/* global cy, describe, it, beforeEach, afterEach, expect */

function addTask({ topic, priority, status, description = '' }) {
  cy.get('#topic').clear().type(topic);
  if (priority) cy.get('#priority').select(priority);
  if (status) cy.get('#status').select(status);
  if (description) cy.get('#description').clear().type(description);
  cy.get('#save-btn').click();
}

function taskCard(topic) {
  return cy
    .contains('[data-cy="task-title"]', topic)
    .closest('[data-cy="task-card"]');
}

describe('Todo app', () => {
  beforeEach(() => {
    cy.visit('/', {
      onBeforeLoad(window) {
        window.localStorage.clear();
      },
    });
  });

  afterEach(() => {
    cy.clearLocalStorage();
  });

  // APP-001, APP-002: Verify the home page and empty state with no saved tasks.
  it('loads the app and shows the empty state', () => {
    cy.location('origin').should('eq', 'http://127.0.0.1:5173');
    cy.contains('h1', 'Basic CRUD ToDo web app').should('be.visible');
    cy.get('#task-form').should('be.visible');
    cy.get('#task-list').should('exist');
    cy.get('[data-cy="task-card"]').should('not.exist');
    cy.contains('#empty-state', 'No tasks yet').should('be.visible');
  });

  // TASK-001, TASK-003: Verify saved text is trimmed and selected task details appear.
  it('creates a task with trimmed text and selected details', () => {
    addTask({
      topic: '  Check automated tests  ',
      priority: 'high',
      status: 'in-progress',
      description: '  Verify the workflow  ',
    });

    taskCard('Check automated tests').within(() => {
      cy.get('[data-cy="task-title"]').should(
        'have.text',
        'Check automated tests',
      );
      cy.get('[data-cy="task-description"]').should(
        'have.text',
        'Verify the workflow',
      );
      cy.get('[data-cy="task-priority"]').should('contain.text', 'High');
      cy.get('[data-cy="task-status"]').should('contain.text', 'In progress');
    });
    cy.contains('#empty-state', 'No tasks yet').should('not.be.visible');
  });

  // TASK-001: Reject blank topics and prevent input longer than 120 characters.
  it('validates the topic and enforces its maximum length', () => {
    cy.get('#topic').should('have.attr', 'required');
    cy.get('#topic').should('have.attr', 'maxlength', '120');
    cy.get('#save-btn').click();
    cy.get('#topic').should(($topic) => {
      expect($topic[0].validity.valueMissing).to.equal(true);
    });
    cy.get('[data-cy="task-card"]').should('not.exist');

    cy.get('#topic').type('   ');
    cy.get('#save-btn').click();
    cy.get('[data-cy="task-card"]').should('not.exist');

    const maxLengthTopic = 'x'.repeat(120);
    cy.get('#topic').clear().type(`${maxLengthTopic}x`);
    cy.get('#topic').should('have.value', maxLengthTopic);
    cy.get('#save-btn').click();
    cy.get('[data-cy="task-title"]').should('have.text', maxLengthTopic);
  });

  // TASK-002: Verify Medium and To do defaults, with description left optional.
  it('uses the default values and accepts an empty description', () => {
    cy.get('#priority').should('have.value', 'medium');
    cy.get('#status').should('have.value', 'todo');
    cy.get('#description').should('have.value', '');

    addTask({ topic: 'Default task' });

    taskCard('Default task').within(() => {
      cy.get('[data-cy="task-description"]').should('be.empty');
      cy.get('[data-cy="task-priority"]').should('contain.text', 'Medium');
      cy.get('[data-cy="task-status"]').should('contain.text', 'To do');
    });
  });

  // TASK-001, TASK-002: Verify the optional description can be left empty.
  it('creates a task with an empty optional description', () => {
    cy.get('#description').should('not.have.attr', 'required');

    addTask({ topic: 'Task without description' });

    taskCard('Task without description').within(() => {
      cy.get('[data-cy="task-description"]').should('have.text', '');
    });
  });

  // TASK-004: Verify Edit loads saved values and Update changes the existing task.
  it('edits a task without creating a duplicate', () => {
    addTask({
      topic: 'Original task',
      priority: 'high',
      status: 'in-progress',
      description: 'Original details',
    });

    taskCard('Original task').contains('button', 'Edit').click();
    cy.contains('#form-title', 'Edit Task').should('be.visible');
    cy.get('#topic').should('have.value', 'Original task');
    cy.get('#priority').should('have.value', 'high');
    cy.get('#status').should('have.value', 'in-progress');
    cy.get('#description').should('have.value', 'Original details');

    cy.get('#topic').clear().type('Updated task');
    cy.get('#priority').select('low');
    cy.get('#status').select('blocked');
    cy.get('#description').clear().type('Updated details');
    cy.get('#save-btn').click();

    cy.get('[data-cy="task-card"]').should('have.length', 1);
    taskCard('Updated task').within(() => {
      cy.get('[data-cy="task-description"]').should(
        'have.text',
        'Updated details',
      );
      cy.get('[data-cy="task-priority"]').should('contain.text', 'Low');
      cy.get('[data-cy="task-status"]').should('contain.text', 'Blocked');
    });
    cy.contains('#form-title', 'Create Task').should('be.visible');
  });

  // TASK-005: Verify Reset discards unsaved edits and leaves the saved task unchanged.
  it('resets the form while editing without changing the task', () => {
    addTask({
      topic: 'Saved task',
      priority: 'high',
      description: 'Saved details',
    });

    taskCard('Saved task').contains('button', 'Edit').click();
    cy.get('#topic').clear().type('Unsaved changes');
    cy.get('#description').clear().type('Unsaved details');
    cy.get('#reset-btn').click();

    cy.contains('#form-title', 'Create Task').should('be.visible');
    cy.get('#save-btn').should('have.text', 'Save Task');
    cy.get('#topic').should('have.value', '');
    cy.get('#priority').should('have.value', 'medium');
    cy.get('#status').should('have.value', 'todo');
    cy.get('#description').should('have.value', '');
    taskCard('Saved task').within(() => {
      cy.get('[data-cy="task-description"]').should(
        'have.text',
        'Saved details',
      );
      cy.get('[data-cy="task-priority"]').should('contain.text', 'High');
    });
    cy.get('[data-cy="task-card"]').should('have.length', 1);
  });

  // TASK-006: Verify Complete marks the task done and changes the action to Undo.
  it('marks a task complete', () => {
    addTask({ topic: 'Complete me' });

    taskCard('Complete me').contains('button', 'Complete').click();

    taskCard('Complete me')
      .should('have.class', 'done')
      .within(() => {
        cy.get('[data-cy="task-status"]').should('contain.text', 'Done');
        cy.contains('button', 'Undo').should('be.visible');
      });
  });

  // TASK-006: Verify creating a task with Done status marks it complete immediately.
  it('creates a task with Done status as completed', () => {
    addTask({ topic: 'Already done', status: 'done' });

    taskCard('Already done')
      .should('have.class', 'done')
      .within(() => {
        cy.get('[data-cy="task-status"]').should('contain.text', 'Done');
        cy.contains('button', 'Undo').should('be.visible');
      });
  });

  // TASK-007: Verify Undo clears completion and restores the To do status.
  it('undoes completion', () => {
    addTask({ topic: 'Undo me' });
    taskCard('Undo me').contains('button', 'Complete').click();
    taskCard('Undo me').contains('button', 'Undo').click();

    taskCard('Undo me')
      .should('not.have.class', 'done')
      .within(() => {
        cy.get('[data-cy="task-status"]').should('contain.text', 'To do');
        cy.contains('button', 'Complete').should('be.visible');
      });
  });

  // TASK-008: Verify confirming deletion removes the task and restores the empty state.
  it('deletes a task after confirmation', () => {
    addTask({ topic: 'Delete me' });
    cy.on('window:confirm', (message) => {
      expect(message).to.equal('Delete this task?');
      return true;
    });

    taskCard('Delete me').contains('button', 'Delete').click();

    cy.get('[data-cy="task-card"]').should('not.exist');
    cy.contains('#empty-state', 'No tasks yet').should('be.visible');
  });

  // TASK-009: Verify cancelling the delete confirmation keeps the task.
  it('keeps a task when deletion is cancelled', () => {
    addTask({ topic: 'Keep me' });
    cy.on('window:confirm', () => false);

    taskCard('Keep me').contains('button', 'Delete').click();

    cy.get('[data-cy="task-card"]').should('have.length', 1);
    taskCard('Keep me').should('be.visible');
  });

  // TASK-008: Verify deleting one task keeps the remaining tasks in the list.
  it('deletes only the confirmed task', () => {
    addTask({ topic: 'Delete this task' });
    addTask({ topic: 'Keep this task' });
    cy.on('window:confirm', (message) => {
      expect(message).to.equal('Delete this task?');
      return true;
    });

    taskCard('Delete this task').contains('button', 'Delete').click();

    cy.get('[data-cy="task-card"]').should('have.length', 1);
    cy.contains('[data-cy="task-title"]', 'Delete this task').should(
      'not.exist',
    );
    taskCard('Keep this task').should('be.visible');
  });

  // TASK-008: Verify multiple tasks can be deleted sequentially.
  it('bulk deletes multiple tasks', () => {
    addTask({ topic: 'Bulk delete task 1' });
    addTask({ topic: 'Bulk delete task 2' });
    addTask({ topic: 'Bulk delete task 3' });
    cy.on('window:confirm', () => true);

    taskCard('Bulk delete task 1').contains('button', 'Delete').click();
    cy.get('[data-cy="task-card"]').should('have.length', 2);

    taskCard('Bulk delete task 2').contains('button', 'Delete').click();
    cy.get('[data-cy="task-card"]').should('have.length', 1);

    taskCard('Bulk delete task 3').contains('button', 'Delete').click();
    cy.get('[data-cy="task-card"]').should('not.exist');
    cy.contains('#empty-state', 'No tasks yet').should('be.visible');
  });

  // TASK-010: Verify incomplete-first, priority-first, and newest-first ordering.
  it('sorts tasks by completion, priority, and creation time', () => {
    cy.clock(Date.UTC(2026, 0, 1));

    addTask({ topic: 'Medium older' });
    cy.tick(1);
    addTask({ topic: 'Medium newer' });
    cy.tick(1);
    addTask({ topic: 'Low active', priority: 'low' });
    cy.tick(1);
    addTask({ topic: 'High active', priority: 'high' });
    cy.tick(1);
    addTask({ topic: 'Low completed', priority: 'low' });
    taskCard('Low completed').contains('button', 'Complete').click();
    cy.tick(1);
    addTask({ topic: 'High completed', priority: 'high', status: 'done' });

    cy.get('[data-cy="task-card"]').then(($tasks) => {
      const topics = [...$tasks].map((task) =>
        task.querySelector('[data-cy="task-title"]').textContent.trim(),
      );
      expect(topics).to.deep.equal([
        'High active',
        'Medium newer',
        'Medium older',
        'Low active',
        'High completed',
        'Low completed',
      ]);
    });
  });

  // TASK-012: Verify priority filters show matching tasks and can be cleared.
  it('filters tasks by priority and clears the filter when selected again', () => {
    addTask({ topic: 'Low task', priority: 'low' });
    addTask({ topic: 'Medium task', priority: 'medium' });
    addTask({ topic: 'High task', priority: 'high' });

    cy.get('[data-priority-filter="medium"]').click();
    cy.get('[data-cy="task-card"]').should('have.length', 1);
    taskCard('Medium task').should('be.visible');
    cy.get('[data-cy="task-title"]').should('not.contain.text', 'Low task');
    cy.get('[data-cy="task-title"]').should('not.contain.text', 'High task');
    cy.get('[data-priority-filter="medium"]').should(
      'have.attr',
      'aria-pressed',
      'true',
    );

    cy.get('[data-priority-filter="medium"]').click();
    cy.get('[data-cy="task-card"]').should('have.length', 3);
    cy.get('[data-priority-filter="medium"]').should(
      'have.attr',
      'aria-pressed',
      'false',
    );

    cy.get('[data-priority-filter="medium"]').click();
    cy.get('[data-cy="task-card"]').should('have.length', 1);
    cy.get('[data-cy="clear-priority-filter"]').click();
    cy.get('[data-cy="task-card"]').should('have.length', 3);
    cy.get('[data-cy="clear-priority-filter"]').should(
      'have.attr',
      'aria-pressed',
      'true',
    );

    cy.get('[data-priority-filter="low"]').click();
    cy.get('[data-cy="task-card"]').should('have.length', 1);
    taskCard('Low task').should('be.visible');
    cy.get('[data-priority-filter="high"]').click();
    cy.get('[data-cy="task-card"]').should('have.length', 1);
    taskCard('High task').should('be.visible');
    cy.get('[data-cy="clear-priority-filter"]').click();
    cy.get('[data-cy="task-card"]').should('have.length', 3);
  });

  it('shows an empty state when no tasks match the selected priority', () => {
    addTask({ topic: 'Only high task', priority: 'high' });

    cy.get('[data-priority-filter="low"]').click();
    cy.get('[data-cy="task-card"]').should('not.exist');
    cy.contains('#empty-state', 'No tasks with this priority.').should(
      'be.visible',
    );
  });

  // TASK-011: Verify created and edited tasks persist, and deleted tasks stay deleted.
  it('persists task edits and deletions after reload', () => {
    addTask({ topic: 'Before reload' });
    cy.reload();
    taskCard('Before reload').should('be.visible');

    taskCard('Before reload').contains('button', 'Edit').click();
    cy.get('#topic').clear().type('After reload');
    cy.get('#save-btn').click();
    cy.reload();

    cy.get('[data-cy="task-card"]').should('have.length', 1);
    taskCard('After reload').should('be.visible');
    cy.on('window:confirm', () => true);
    taskCard('After reload').contains('button', 'Delete').click();
    cy.reload();
    cy.get('[data-cy="task-card"]').should('not.exist');
    cy.contains('#empty-state', 'No tasks yet').should('be.visible');
  });

  // SYS-001: Verify GET /health responds with an OK status.
  it('returns a healthy response from the health endpoint', () => {
    cy.request('/health').its('body').should('deep.equal', { status: 'ok' });
  });

  // SYS-002: Verify GET /version returns non-empty app name and version values.
  it('returns app metadata from the version endpoint', () => {
    cy.request('/version')
      .its('body')
      .should((body) => {
        expect(body.name).to.be.a('string').and.not.be.empty;
        expect(body.version).to.be.a('string').and.not.be.empty;
      });
  });
});
