// TaskFlow — pure helpers
export const STORAGE_KEY = 'task-flow:state:v1';

export const PRIORITIES = ['low', 'medium', 'high'];
export const PRIORITY_LABELS = { low: 'Thấp', medium: 'Trung bình', high: 'Cao' };
export const PRIORITY_COLORS = { low: '#15803d', medium: '#ca8a04', high: '#dc2626' };

export const STATUSES = ['todo', 'doing', 'done'];
export const STATUS_LABELS = { todo: 'Cần làm', doing: 'Đang làm', done: 'Hoàn thành' };

export const CATEGORIES = ['Dự án', 'Công việc', 'Cá nhân', 'Học tập', 'Sức khỏe', 'Khác'];

export function genId(prefix = 't') {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36)}`;
}

export function dateStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(d, n) {
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  return out;
}

export function normalizePriority(raw) {
  const v = String(raw || '').trim().toLowerCase();
  return PRIORITIES.includes(v) ? v : 'medium';
}

export function normalizeStatus(raw) {
  const v = String(raw || '').trim().toLowerCase();
  return STATUSES.includes(v) ? v : 'todo';
}

export function normalizeCategory(raw) {
  const v = String(raw || '').trim();
  if (!v) return 'Khác';
  const match = CATEGORIES.find(c => c.toLowerCase() === v.toLowerCase());
  return match || v.slice(0, 30);
}

export function dueLabel(date) {
  if (!date) return null;
  const today = dateStr();
  if (date === today) return 'Hôm nay';
  const d = new Date(date);
  const diff = Math.round((d - new Date(today)) / 86400000);
  if (diff === -1) return 'Hôm qua';
  if (diff < 0) return `Quá hạn ${-diff} ngày`;
  if (diff === 1) return 'Ngày mai';
  if (diff <= 6) return `${diff} ngày nữa`;
  return d.toLocaleDateString('vi-VN');
}

export function isOverdue(date) {
  if (!date) return false;
  return date < dateStr();
}

export function isDueToday(date) {
  return date === dateStr();
}

export function normalizeSubtask(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const text = String(raw.text || '').trim().slice(0, 120);
  if (!text) return null;
  return { id: raw.id || genId('s'), text, done: !!raw.done };
}

export function normalizeTask(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const title = String(raw.title || '').trim().slice(0, 200);
  if (!title) return null;
  return {
    id: raw.id || genId('t'),
    title,
    priority: normalizePriority(raw.priority),
    status: normalizeStatus(raw.status),
    category: normalizeCategory(raw.category),
    dueDate: /^\d{4}-\d{2}-\d{2}$/.test(raw.dueDate || '') ? raw.dueDate : '',
    notes: String(raw.notes || '').trim().slice(0, 400),
    subtasks: Array.isArray(raw.subtasks) ? raw.subtasks.map(normalizeSubtask).filter(Boolean).slice(0, 12) : [],
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

export function normalizeState(raw) {
  const tasks = Array.isArray(raw?.tasks) ? raw.tasks.map(normalizeTask).filter(Boolean) : [];
  return { version: 1, tasks };
}

export function validateState(raw) {
  return normalizeState(raw);
}

export function taskCount(state) {
  return Array.isArray(state?.tasks) ? state.tasks.length : 0;
}

export function statusCounts(state) {
  const tasks = state?.tasks || [];
  return {
    todo: tasks.filter(t => t.status === 'todo').length,
    doing: tasks.filter(t => t.status === 'doing').length,
    done: tasks.filter(t => t.status === 'done').length,
  };
}

export function stats(state) {
  const tasks = state?.tasks || [];
  const open = tasks.filter(t => t.status !== 'done');
  return {
    total: tasks.length,
    done: tasks.filter(t => t.status === 'done').length,
    open: open.length,
    overdue: tasks.filter(t => t.status !== 'done' && isOverdue(t.dueDate)).length,
    dueToday: tasks.filter(t => t.status !== 'done' && isDueToday(t.dueDate)).length,
    high: tasks.filter(t => t.priority === 'high' && t.status !== 'done').length,
  };
}

export function subtaskProgress(task) {
  if (!task?.subtasks?.length) return 1;
  const done = task.subtasks.filter(s => s.done).length;
  return done / task.subtasks.length;
}

export function priorityRank(p) {
  return { low: 1, medium: 2, high: 3 }[p] || 2;
}

export function sortTasks(tasks, sort = 'dueDate') {
  const out = [...(tasks || [])];
  switch (sort) {
    case 'priority':
      out.sort((a, b) => priorityRank(b.priority) - priorityRank(a.priority));
      break;
    case 'createdAt':
      out.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      break;
    case 'updatedAt':
      out.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      break;
    case 'title':
      out.sort((a, b) => a.title.localeCompare(b.title, 'vi'));
      break;
    case 'dueDate':
    default:
      out.sort((a, b) => {
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
  }
  return out;
}

export function filterTasks(state, { status = '', priority = '', category = '', query = '' } = {}) {
  let tasks = state?.tasks || [];
  if (status) tasks = tasks.filter(t => t.status === status);
  if (priority) tasks = tasks.filter(t => t.priority === priority);
  if (category) tasks = tasks.filter(t => t.category === category);
  if (query) {
    const q = query.trim().toLowerCase();
    if (q) {
      tasks = tasks.filter(t =>
        t.title.toLowerCase().includes(q) ||
        t.notes.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    }
  }
  return tasks;
}

export function byCategory(state) {
  const map = {};
  for (const t of state?.tasks || []) {
    map[t.category] = (map[t.category] || 0) + 1;
  }
  return map;
}

export function byPriority(state) {
  const map = { low: 0, medium: 0, high: 0 };
  for (const t of state?.tasks || []) map[t.priority] = (map[t.priority] || 0) + 1;
  return map;
}

export function addTask(state, task) {
  const t = normalizeTask({ ...task, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
  if (!t) return state ?? { version: 1, tasks: [] };
  return { version: 1, tasks: [...(state.tasks || []), t] };
}

export function updateTask(state, id, patch) {
  const tasks = (state?.tasks || []).map(t => {
    if (t.id !== id) return t;
    const merged = normalizeTask({ ...t, ...patch, updatedAt: new Date().toISOString() });
    return merged;
  }).filter(Boolean);
  return { version: 1, tasks };
}

export function deleteTask(state, id) {
  const tasks = (state?.tasks || []).filter(t => t.id !== id);
  return { version: 1, tasks };
}

export function setStatus(state, id, status) {
  return updateTask(state, id, { status: normalizeStatus(status) });
}

export function toggleSubtask(state, taskId, subtaskId) {
  const tasks = (state?.tasks || []).map(t => {
    if (t.id !== taskId) return t;
    const subtasks = t.subtasks.map(s => s.id === subtaskId ? { ...s, done: !s.done } : s);
    return { ...t, subtasks, updatedAt: new Date().toISOString() };
  });
  return { version: 1, tasks };
}

export function addSubtask(state, taskId, text) {
  const subtask = normalizeSubtask({ text });
  if (!subtask) return state;
  const tasks = (state?.tasks || []).map(t => t.id === taskId ? { ...t, subtasks: [...t.subtasks, subtask], updatedAt: new Date().toISOString() } : t);
  return { version: 1, tasks };
}

export function deleteSubtask(state, taskId, subtaskId) {
  const tasks = (state?.tasks || []).map(t => t.id === taskId ? { ...t, subtasks: t.subtasks.filter(s => s.id !== subtaskId), updatedAt: new Date().toISOString() } : t);
  return { version: 1, tasks };
}

export function allCategories(state) {
  return [...new Set([...(state?.tasks || []).map(t => t.category)])].sort();
}

// ---------- v2: due-soon + export ----------
export function dueSoon(state, days = 7) {
  const today = new Date();
  const day = d => new Date(d);
  return (state?.tasks || []).filter(t => {
    if (!t.dueDate || t.status === 'done') return false;
    const d = day(t.dueDate);
    const diff = Math.round((d - today) / 86400000);
    return diff <= days;
  }).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export function exportTasksMarkdown(state) {
  const tasks = [...(state?.tasks || [])].sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));
  if (!tasks.length) return '';
  const lines = ['# 📋 TaskFlow — Export', '', `> ${tasks.length} công việc · ${new Date().toLocaleString('vi-VN')}`, '', '---', ''];
  for (const t of tasks) {
    const checklist = t.subtasks.map(s => `- [${s.done ? 'x' : ' '}] ${s.text}`).join('\n');
    lines.push(`## ${t.status === 'done' ? '✅' : t.priority === 'high' ? '🔥' : '▫️'} ${t.title}`);
    lines.push('');
    lines.push(`- 🏷️ ${t.category || '—'} · ${PRIORITY_LABELS[t.priority] || t.priority} · ${STATUS_LABELS[t.status] || t.status}`);
    if (t.dueDate) lines.push(`- 📅 ${t.dueDate}`);
    if (t.notes) lines.push('', t.notes);
    if (checklist) lines.push('', checklist);
    lines.push('', '---', '');
  }
  return lines.join('\n');
}
