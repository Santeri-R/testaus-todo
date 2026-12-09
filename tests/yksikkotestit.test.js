import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createTask,
  escapeHtml,
  generateId,
  loadTasks,
  saveTasks,
  sortTasks,
  statusLabel,
  toggleTaskCompletion,
  updateTask,
} from '../public/taskStore.js';

function createStorage() {
  const values = new Map();
  return {
    getItem: vi.fn((key) => (values.has(key) ? values.get(key) : null)),
    setItem: vi.fn((key, value) => values.set(key, String(value))),
    clear: vi.fn(() => values.clear()),
  };
}

beforeEach(() => {
  vi.stubGlobal('localStorage', createStorage());
});

// UNIT-TASK-011, UNIT-TASK-012: Verify task persistence and malformed storage handling.
describe('loadTasks and saveTasks', () => {
  it('returns an empty array when storage is empty', () => {
    expect(loadTasks()).toEqual([]);
  });

  it('loads an array saved in localStorage', () => {
    const tasks = [{ id: 't_1', topic: 'Stored task' }];
    saveTasks(tasks);

    expect(loadTasks()).toEqual(tasks);
  });

  it('returns an empty array for invalid JSON', () => {
    localStorage.setItem('todo_tasks_v1', '{invalid');

    expect(loadTasks()).toEqual([]);
  });

  it('returns an empty array when storage contains a non-array value', () => {
    localStorage.setItem('todo_tasks_v1', '{"topic":"not an array"}');

    expect(loadTasks()).toEqual([]);
  });

  it('serializes the complete task array', () => {
    const tasks = [
      { id: 't_1', topic: 'First' },
      { id: 't_2', topic: 'Second' },
    ];

    saveTasks(tasks);

    expect(localStorage.setItem).toHaveBeenCalledWith(
      'todo_tasks_v1',
      JSON.stringify(tasks),
    );
  });
});

// UNIT-TASK-013: Verify task IDs use the expected prefix and remain distinct.
describe('generateId', () => {
  it('creates a string ID with the task prefix', () => {
    expect(generateId()).toMatch(/^t_[a-z0-9]+[a-z0-9]+$/);
  });

  it('generates different IDs for consecutive calls', () => {
    expect(generateId()).not.toBe(generateId());
  });
});

// UNIT-SEC-001: Verify task text is escaped before it is rendered as HTML.
describe('escapeHtml', () => {
  it('escapes HTML special characters', () => {
    expect(escapeHtml(`<img src="x" onerror='alert(1)'>&`)).toBe(
      '&lt;img src=&quot;x&quot; onerror=&#039;alert(1)&#039;&gt;&amp;',
    );
  });

  it('converts non-string values to text', () => {
    expect(escapeHtml(null)).toBe('null');
  });
});

// UNIT-TASK-009: Verify human-readable labels for known and unknown statuses.
describe('statusLabel', () => {
  it.each([
    ['todo', 'To do'],
    ['in-progress', 'In progress'],
    ['blocked', 'Blocked'],
    ['done', 'Done'],
  ])('returns a readable label for %s', (status, label) => {
    expect(statusLabel(status)).toBe(label);
  });

  it('returns unknown statuses unchanged', () => {
    expect(statusLabel('archived')).toBe('archived');
  });
});

// UNIT-TASK-001, UNIT-TASK-003, UNIT-TASK-006: Verify new task fields, defaults, and completion state.
describe('createTask', () => {
  it('builds a task with payload, ID, completion, and timestamps', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.123456);

    const task = createTask(
      {
        topic: 'Test task',
        priority: 'high',
        status: 'in-progress',
        description: 'Details',
      },
      1700000000000,
    );

    expect(task).toMatchObject({
      topic: 'Test task',
      priority: 'high',
      status: 'in-progress',
      description: 'Details',
      completed: false,
      createdAt: 1700000000000,
      updatedAt: 1700000000000,
    });
    expect(task.id).toMatch(/^t_/);

    vi.restoreAllMocks();
  });

  it('marks a task with Done status as completed', () => {
    const task = createTask(
      {
        topic: 'Done task',
        priority: 'medium',
        status: 'done',
        description: '',
      },
      100,
    );

    expect(task.completed).toBe(true);
  });

  it('accepts an empty description', () => {
    const task = createTask(
      { topic: 'No details', priority: 'low', status: 'todo', description: '' },
      100,
    );

    expect(task.description).toBe('');
  });
});

// UNIT-TASK-005, UNIT-TASK-006: Verify updates preserve identity and apply status changes.
describe('updateTask', () => {
  const existing = {
    id: 't_1',
    topic: 'Old',
    priority: 'low',
    status: 'todo',
    description: 'Old details',
    completed: false,
    createdAt: 10,
    updatedAt: 10,
  };

  it('updates fields and timestamps without replacing the ID or creation time', () => {
    const payload = {
      topic: 'New',
      priority: 'high',
      status: 'blocked',
      description: 'New details',
    };

    expect(updateTask(existing, payload, 20)).toEqual({
      ...existing,
      ...payload,
      completed: false,
      updatedAt: 20,
    });
  });

  it('marks a task completed when status is changed to Done', () => {
    const updated = updateTask(
      existing,
      { topic: 'New', priority: 'medium', status: 'done', description: '' },
      30,
    );

    expect(updated.completed).toBe(true);
  });

  it('does not mutate the existing task', () => {
    updateTask(
      existing,
      { topic: 'New', priority: 'medium', status: 'todo', description: '' },
      30,
    );

    expect(existing.topic).toBe('Old');
  });
});

// UNIT-TASK-007, UNIT-TASK-008: Verify completion toggling and status restoration.
describe('toggleTaskCompletion', () => {
  const baseTask = {
    id: 't_1',
    topic: 'Task',
    priority: 'medium',
    status: 'in-progress',
    description: '',
    completed: false,
    createdAt: 10,
    updatedAt: 10,
  };

  it('marks an incomplete task as done', () => {
    expect(toggleTaskCompletion(baseTask, 20)).toMatchObject({
      completed: true,
      status: 'done',
      updatedAt: 20,
    });
  });

  it('changes Done status back to To do when undone', () => {
    const completed = { ...baseTask, completed: true, status: 'done' };

    expect(toggleTaskCompletion(completed, 20)).toMatchObject({
      completed: false,
      status: 'todo',
      updatedAt: 20,
    });
  });

  it('preserves a non-Done status when a task is toggled off', () => {
    const completed = { ...baseTask, completed: true, status: 'blocked' };

    expect(toggleTaskCompletion(completed, 20)).toMatchObject({
      completed: false,
      status: 'blocked',
    });
  });

  it('does not mutate the original task', () => {
    toggleTaskCompletion(baseTask, 20);

    expect(baseTask.completed).toBe(false);
  });
});

// UNIT-TASK-010: Verify completion, priority, and creation-time ordering.
describe('sortTasks', () => {
  it('orders incomplete tasks before completed tasks', () => {
    const low = { completed: false, priority: 'low', createdAt: 30 };
    const done = { completed: true, priority: 'high', createdAt: 50 };

    expect(sortTasks([done, low])).toEqual([low, done]);
  });

  it('orders High before Medium before Low within each completion group', () => {
    const tasks = [
      { completed: false, priority: 'low', createdAt: 30 },
      { completed: false, priority: 'medium', createdAt: 30 },
      { completed: false, priority: 'high', createdAt: 30 },
    ];

    expect(sortTasks(tasks).map((task) => task.priority)).toEqual([
      'high',
      'medium',
      'low',
    ]);
  });

  it('orders equal-priority tasks newest first', () => {
    const older = { completed: false, priority: 'medium', createdAt: 10 };
    const newer = { completed: false, priority: 'medium', createdAt: 20 };

    expect(sortTasks([older, newer])).toEqual([newer, older]);
  });

  it('does not mutate the input array', () => {
    const tasks = [
      { completed: false, priority: 'low', createdAt: 10 },
      { completed: false, priority: 'high', createdAt: 20 },
    ];
    const original = [...tasks];

    sortTasks(tasks);

    expect(tasks).toEqual(original);
  });
});
