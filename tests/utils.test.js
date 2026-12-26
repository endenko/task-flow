import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  STATUSES, PRIORITIES, CATEGORIES, genId, dateStr, addDays, normalizePriority,
  normalizeStatus, normalizeCategory, dueLabel, isOverdue, isDueToday,
  normalizeSubtask, normalizeTask, normalizeState, validateState, taskCount,
  statusCounts, stats, subtaskProgress, priorityRank, sortTasks, filterTasks,
  byCategory, byPriority, addTask, updateTask, deleteTask, setStatus,
  toggleSubtask, addSubtask, deleteSubtask, allCategories, STATUS_LABELS,
  PRIORITY_LABELS, PRIORITY_COLORS,
} from '../js/utils.js';
import { SEED_TASKS } from '../js/data.js';

test('genId unique', () => { assert.notEqual(genId('x'), genId('x')); });

test('dateStr format', () => {
  assert.equal(dateStr(new Date(2026, 11, 26)), '2026-12-26');
});

test('addDays works', () => {
  const out = addDays(new Date(2026, 0, 1), 1);
  assert.equal(out.getMonth() + 1, 1);
  assert.equal(out.getDate(), 2);
});

test('normalizePriority coerces', () => {
  assert.equal(normalizePriority('High'), 'high');
  assert.equal(normalizePriority('medium'), 'medium');
  assert.equal(normalizePriority('bogus'), 'medium');
});

test('normalizeStatus coerces', () => {
  assert.equal(normalizeStatus('done'), 'done');
  assert.equal(normalizeStatus('garbage'), 'todo');
});

test('normalizeCategory coerces', () => {
  assert.equal(normalizeCategory('dự án'), 'Dự án');
  assert.equal(normalizeCategory('xyzzy'), 'xyzzy');
  assert.equal(normalizeCategory(''), 'Khác');
});

test('dueLabel returns Hôm nay for today', () => {
  assert.equal(dueLabel(dateStr()), 'Hôm nay');
});

test('dueLabel returns Hôm qua for yesterday', () => {
  const d = new Date(); d.setDate(d.getDate() - 1);
  assert.equal(dueLabel(dateStr(d)), 'Hôm qua');
});

test('isOverdue true for past dates', () => {
  const d = new Date(); d.setDate(d.getDate() - 3);
  assert.equal(isOverdue(dateStr(d)), true);
  assert.equal(isOverdue(dateStr()), false);
});

test('isDueToday', () => {
  assert.equal(isDueToday(dateStr()), true);
  assert.equal(isDueToday(''), false);
});

test('normalizeSubtask requires text', () => {
  assert.equal(normalizeSubtask({}), null);
  const s = normalizeSubtask({ text: 'Hello', done: true });
  assert.equal(s.text, 'Hello');
  assert.equal(s.done, true);
});

test('normalizeTask requires title', () => {
  assert.equal(normalizeTask({}), null);
  assert.equal(normalizeTask({ title: '  ' }), null);
  const t = normalizeTask({ title: 'T', priority: 'high', status: 'doing', subtasks: [{ text: 'a', done: true }] });
  assert.equal(t.priority, 'high');
  assert.equal(t.subtasks.length, 1);
});

test('normalizeState produces default', () => {
  const s = normalizeState(null);
  assert.deepEqual(s.tasks, []);
  assert.equal(s.version, 1);
});

test('validateState sanitizes', () => {
  const s = validateState({ tasks: [{ title: 'A', subtasks: [{ text: 'x', done: true }] }] });
  assert.equal(s.tasks[0].subtasks.length, 1);
});

test('counts', () => {
  const s = { version: 1, tasks: [
    { title: 'A', status: 'todo' }, { title: 'B', status: 'doing' }, { title: 'C', status: 'done' },
  ]};
  assert.equal(taskCount(s), 3);
  const sc = statusCounts(s);
  assert.equal(sc.todo, 1); assert.equal(sc.doing, 1); assert.equal(sc.done, 1);
});

test('stats computes', () => {
  const today = dateStr();
  const past = new Date(); past.setDate(past.getDate() - 2);
  const s = { version: 1, tasks: [
    { title: 'A', status: 'todo', priority: 'high', dueDate: past.toISOString().slice(0, 10), subtasks: [] },
    { title: 'B', status: 'done', priority: 'low', dueDate: today, subtasks: [] },
    { title: 'C', status: 'doing', priority: 'medium', dueDate: today, subtasks: [] },
  ]};
  const st = stats(s);
  assert.equal(st.total, 3);
  assert.equal(st.done, 1);
  assert.equal(st.open, 2);
  assert.equal(st.overdue, 1);
  assert.equal(st.dueToday, 1);
  assert.equal(st.high, 1);
});

test('subtaskProgress', () => {
  assert.equal(subtaskProgress({ subtasks: [] }), 1);
  assert.equal(subtaskProgress({ subtasks: [{ text: 'a', done: true }, { text: 'b', done: false }] }), 0.5);
  assert.equal(subtaskProgress({ subtasks: [{ text: 'a', done: true }] }), 1);
});

test('priorityRank', () => {
  assert.equal(priorityRank('high'), 3);
  assert.equal(priorityRank('low'), 1);
});

test('sortTasks by dueDate/priority/title', () => {
  const tasks = [
    { title: 'B', priority: 'high', dueDate: '2026-12-30' },
    { title: 'A', priority: 'low', dueDate: '2026-12-28' },
    { title: 'C', priority: 'medium', dueDate: '' },
  ];
  assert.equal(sortTasks(tasks, 'priority')[0].priority, 'high');
  assert.equal(sortTasks(tasks, 'title')[0].title, 'A');
  const byDue = sortTasks(tasks, 'dueDate');
  assert.equal(byDue[byDue.length - 1].dueDate, ''); // no date last
});

test('filterTasks', () => {
  const s = { tasks: [
    { title: 'Fix bug', status: 'todo', priority: 'high', category: 'Dự án', notes: '' },
    { title: 'Write docs', status: 'doing', priority: 'low', category: 'Công việc', notes: 'note' },
    { title: 'Run', status: 'done', priority: 'medium', category: 'Sức khỏe', notes: '' },
  ]};
  assert.equal(filterTasks(s, { status: 'todo' }).length, 1);
  assert.equal(filterTasks(s, { priority: 'high' }).length, 1);
  assert.equal(filterTasks(s, { category: 'Sức khỏe' }).length, 1);
  assert.equal(filterTasks(s, { query: 'bug' }).length, 1);
  assert.equal(filterTasks(s, { query: '' }).length, 3);
});

test('byCategory and byPriority', () => {
  const s = { tasks: [
    { category: 'Dự án', priority: 'high' },
    { category: 'Dự án', priority: 'low' },
    { category: 'Công việc', priority: 'high' },
  ]};
  const bc = byCategory(s);
  assert.equal(bc['Dự án'], 2);
  const bp = byPriority(s);
  assert.equal(bp.high, 2);
  assert.equal(bp.low, 1);
});

test('addTask appends', () => {
  const s = addTask({ version: 1, tasks: [] }, { title: 'X', priority: 'low' });
  assert.equal(s.tasks.length, 1);
  assert.equal(s.tasks[0].priority, 'low');
});

test('updateTask patches', () => {
  const s = { version: 1, tasks: [{ id: 'a', title: 'A', status: 'todo', priority: 'medium', category: 'Khác', notes: '', subtasks: [], dueDate: '', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' }] };
  const after = updateTask(s, 'a', { title: 'B', priority: 'high' });
  assert.equal(after.tasks[0].title, 'B');
  assert.equal(after.tasks[0].priority, 'high');
});

test('deleteTask removes', () => {
  const s = { version: 1, tasks: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }] };
  assert.equal(deleteTask(s, 'a').tasks.length, 1);
});

test('setStatus changes status', () => {
  const s = { version: 1, tasks: [{ id: 'a', title: 'A', status: 'todo' }] };
  const after = setStatus(s, 'a', 'done');
  assert.equal(after.tasks[0].status, 'done');
});

test('toggleSubtask and add/delete', () => {
  const s = { version: 1, tasks: [{ id: 'a', title: 'T', status: 'todo', subtasks: [{ id: 's-1', text: 'X', done: false }] }] };
  const after = toggleSubtask(s, 'a', 's-1');
  assert.equal(after.tasks[0].subtasks[0].done, true);
  const after2 = addSubtask(s, 'a', 'new item');
  assert.equal(after2.tasks[0].subtasks.length, 2);
  const after3 = deleteSubtask(after2, 'a', after2.tasks[0].subtasks[1].id);
  assert.equal(after3.tasks[0].subtasks.length, 1);
});

test('allCategories lists unique', () => {
  const s = { tasks: [{ category: 'A' }, { category: 'B' }, { category: 'A' }] };
  assert.deepEqual(allCategories(s), ['A', 'B']);
});

test('labels and colors', () => {
  for (const s of STATUSES) assert.ok(STATUS_LABELS[s]);
  for (const p of PRIORITIES) assert.ok(PRIORITY_LABELS[p] && PRIORITY_COLORS[p]);
});

test('seed data structure', () => {
  assert.ok(SEED_TASKS.length >= 6);
  assert.ok(SEED_TASKS.every(t => t.title));
});

import { dueSoon, exportTasksMarkdown } from '../js/utils.js';

test('dueSoon returns overdue + due within N days, done excluded', () => {
  const today = dateStr();
  const s = { tasks: [
    { id: 'a', title: 'Overdue', status: 'todo', dueDate: dateStr(addDays(today, -2)) },
    { id: 'b', title: 'Today', status: 'todo', dueDate: today },
    { id: 'c', title: 'Soon', status: 'doing', dueDate: dateStr(addDays(today, 5)) },
    { id: 'd', title: 'Far', status: 'todo', dueDate: dateStr(addDays(today, 30)) },
    { id: 'e', title: 'Done', status: 'done', dueDate: today },
    { id: 'f', title: 'NoDue', status: 'todo', dueDate: '' },
  ]};
  const out = dueSoon(s, 7);
  const ids = out.map(t => t.id);
  assert.deepEqual(ids, ['a', 'b', 'c']);
});

test('exportTasksMarkdown produces doc with all tasks', () => {
  const s = { tasks: [
    { id: 'a', title: 'Alpha', status: 'todo', priority: 'high', category: 'Dự án', dueDate: '2026-12-30', notes: '', subtasks: [{ id: 's1', text: 'step 1', done: false }] },
    { id: 'b', title: 'Beta', status: 'done', priority: 'low', category: 'Cá nhân', dueDate: '', notes: 'some notes', subtasks: [] },
  ]};
  const md = exportTasksMarkdown(s);
  assert.ok(md.includes('TaskFlow'));
  assert.ok(md.includes('Alpha'));
  assert.ok(md.includes('Beta'));
  assert.ok(md.includes('- [ ] step 1'));
  assert.ok(md.includes('some notes'));
});

test('exportTasksMarkdown empty', () => {
  assert.equal(exportTasksMarkdown({ tasks: [] }), '');
});

test('dueSoon sort by dueDate asc', () => {
  const t = dateStr();
  const s = { tasks: [
    { id: 'a', title: 'Late', status: 'todo', dueDate: dateStr(addDays(t, 6)) },
    { id: 'b', title: 'Soon', status: 'todo', dueDate: dateStr(addDays(t, 1)) },
  ]};
  assert.equal(dueSoon(s, 7)[0].id, 'b');
});
