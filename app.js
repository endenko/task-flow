// TaskFlow — app logic
import {
  STORAGE_KEY, STATUSES, STATUS_LABELS, PRIORITIES, PRIORITY_LABELS, PRIORITY_COLORS,
  CATEGORIES, normalizeState, taskCount, statusCounts, stats, subtaskProgress,
  sortTasks, filterTasks, byCategory, byPriority, addTask, updateTask, deleteTask,
  setStatus, toggleSubtask, addSubtask, deleteSubtask, allCategories,
  dueLabel, isOverdue, isDueToday, dateStr, addDays, genId, dueSoon, exportTasksMarkdown,
} from './js/utils.js';
import { SEED_TASKS } from './js/data.js';

const $ = id => document.getElementById(id);

let state = load();
let editingId = null;
let toastTimer = null;
let pendingSubtasks = []; // working list of {id, text, done}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed();
    const parsed = JSON.parse(raw);
    const normalized = normalizeState(parsed);
    if (!normalized.tasks.length) return seed();
    return normalized;
  } catch {
    return seed();
  }
}

function seed() {
  const s = normalizeState({ tasks: SEED_TASKS.map(t => ({ ...t, id: t.id || genId('t') })) });
  save(s);
  return s;
}

function save(s = state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}

function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function setView(name) {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.view === name));
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === `view-${name}`));
  if (name === 'dashboard') renderDashboard();
  if (name === 'board') renderBoard();
}

// ---------- dashboard ----------
function renderDashboard() {
  const st = stats(state);
  $('topbarStats').innerHTML = `<span class="stat-pill">📋 <strong>${st.open}</strong> đang làm</span><span class="stat-pill">✅ <strong>${st.done}</strong> xong</span><span class="stat-pill">⚠️ <strong>${st.overdue}</strong> quá hạn</span>`;

  $('statsGrid').innerHTML = `
    <div class="stat-card"><div class="label">Tổng tasks</div><div class="value">${st.total}</div></div>
    <div class="stat-card"><div class="label">Đang làm</div><div class="value">${st.open}</div></div>
    <div class="stat-card red"><div class="label">Quá hạn</div><div class="value">${st.overdue}</div></div>
    <div class="stat-card"><div class="label">Hôm nay</div><div class="value">${st.dueToday}</div></div>
  `;

  const bp = byPriority(state);
  $('priorityStats').innerHTML = PRIORITIES.slice().reverse().map(p => `
    <div class="mini-row"><span>${priorityIcon(p)} ${PRIORITY_LABELS[p]}</span><span class="mini-pill">${bp[p] || 0}</span></div>
  `).join('');

  const bc = byCategory(state);
  const entries = Object.entries(bc).sort((a, b) => b[1] - a[1]);
  $('categoryStats').innerHTML = entries.length
    ? entries.map(([c, count]) => `<div class="mini-row"><span>📂 ${escapeHtml(c)}</span><span class="mini-pill">${count}</span></div>`).join('')
    : '<div class="empty">Chưa có danh mục</div>';

  // v2: soon-due / overdue panel
  const soon = dueSoon(state, 7).slice(0, 6);
  $('dueSoonPanel').innerHTML = soon.length
    ? soon.map(t => {
        const over = isOverdue(t.dueDate);
        const today = isDueToday(t.dueDate);
        const badgeClass = over ? 'overdue' : today ? 'today' : 'soon';
        const badgeText = over ? 'QUÁ HẠN' : today ? 'HÔM NAY' : dueLabel(t.dueDate);
        return `<div class="due-row ${over ? 'overdue' : ''}" data-id="${t.id}">
          <div class="due-title">${escapeHtml(t.title)}</div>
          <span class="due-badge ${badgeClass}">${badgeText}</span>
        </div>`;
      }).join('')
    : '<div class="empty">Không có công việc trong 7 ngày tới 🎉</div>';
  $('dueSoonPanel').querySelectorAll('.due-row').forEach(el => {
    el.addEventListener('click', () => openEdit(el.dataset.id));
  });
}

function priorityIcon(p) {
  return { low: '🌱', medium: '⚡', high: '🔥' }[p] || '⚡';
}

// ---------- board ----------
function renderBoard() {
  renderDashboard(); // keep topbar stats in sync
  const query = $('searchInput').value;
  const priority = $('priorityFilter').value;
  const category = $('categoryFilter').value;
  const sort = $('sortBy').value;

  populateCategoryFilter();

  const tasks = sortTasks(filterTasks(state, { priority, category, query }), sort);
  const grouped = { todo: [], doing: [], done: [] };
  for (const t of tasks) grouped[t.status].push(t);

  for (const status of STATUSES) {
    $(`count-${status}`).textContent = grouped[status].length;
    const body = document.querySelector(`.kanban-col-body[data-status="${status}"]`);
    body.innerHTML = grouped[status].length
      ? grouped[status].map(t => renderTaskCard(t)).join('')
      : '<div class="kanban-empty">Trống</div>';

    // drag events
    body.addEventListener('dragover', e => { e.preventDefault(); body.classList.add('drag-over'); });
    body.addEventListener('dragleave', () => body.classList.remove('drag-over'));
    body.addEventListener('drop', e => {
      e.preventDefault();
      body.classList.remove('drag-over');
      const id = e.dataTransfer.getData('text/plain');
      const task = state.tasks.find(t => t.id === id);
      if (!task) return;
      if (task.status !== status) {
        state = setStatus(state, id, status);
        save();
        renderBoard();
        toast(`Đã chuyển sang "${STATUS_LABELS[status]}"`);
      }
    });

    body.querySelectorAll('.task-card').forEach(card => {
      card.addEventListener('dragstart', e => {
        if (e.target.closest('[data-action]')) { e.preventDefault(); return; }
        e.dataTransfer.setData('text/plain', card.dataset.id);
        card.classList.add('dragging');
      });
      card.addEventListener('dragend', () => card.classList.remove('dragging'));
      card.addEventListener('click', e => {
        const act = e.target.closest('[data-action]');
        if (act) {
          e.stopPropagation();
          const taskId = card.dataset.id;
          const current = state.tasks.find(x => x.id === taskId);
          if (!current) return;
          state = setStatus(state, taskId, current.status === 'done' ? 'todo' : 'done');
          save();
          renderBoard();
          toast(current.status === 'done' ? 'Đã bỏ hoàn thành 📋' : 'Đã hoàn thành ✅');
          return;
        }
        openEdit(card.dataset.id);
      });
    });
  }
}

function renderTaskCard(t) {
  const pct = Math.round(subtaskProgress(t) * 100);
  const due = dueLabel(t.dueDate);
  const overdue = t.dueDate && t.status !== 'done' && isOverdue(t.dueDate);
  const subDone = t.subtasks.filter(s => s.done).length;
  const isDone = t.status === 'done';
  return `
    <div class="task-card ${isDone ? 'done' : ''}" draggable="true" data-id="${t.id}">
      <button class="complete-btn" data-action="toggle-done" title="${isDone ? 'Bỏ hoàn thành' : 'Hoàn thành'}">${isDone ? '✓' : '○'}</button>
      <div class="task-title">${escapeHtml(t.title)}</div>
      <div class="task-meta">
        <span class="task-priority ${t.priority}">${PRIORITY_LABELS[t.priority]}</span>
        ${t.category ? `<span class="task-cat">${escapeHtml(t.category)}</span>` : ''}
      </div>
      ${due ? `<div class="task-due ${overdue ? 'overdue' : ''}">${overdue ? '⚠️ ' : '📅 '}${escapeHtml(due)}</div>` : ''}
      ${t.subtasks.length ? `
        <div class="task-progress"><div class="task-progress-fill" style="width:${pct}%"></div></div>
        <div class="task-sub">${subDone}/${t.subtasks.length} subtasks</div>
      ` : ''}
      ${t.notes ? `<div class="task-notes">${escapeHtml(t.notes)}</div>` : ''}
    </div>`;
}

function populateCategoryFilter() {
  const cats = [...new Set([...CATEGORIES, ...allCategories(state)])];
  const current = $('categoryFilter').value;
  $('categoryFilter').innerHTML = `<option value="">Tất cả danh mục</option>${cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}`;
  if (cats.includes(current)) $('categoryFilter').value = current;
}

// ---------- form ----------
function openEdit(id) {
  const t = state.tasks.find(task => task.id === id);
  if (!t) return;
  editingId = id;
  setView('add');
  $('formTitle').textContent = '✏️ Sửa công việc';
  $('fTitle').value = t.title;
  $('fPriority').value = t.priority;
  $('fCategory').value = t.category;
  $('fDueDate').value = t.dueDate || '';
  $('fStatus').value = t.status;
  $('fNotes').value = t.notes || '';
  pendingSubtasks = t.subtasks.map(s => ({ ...s }));
  renderSubtaskList();
  $('btnCancelEdit').style.display = '';
  $('btnDelete').style.display = '';
}

function clearForm() {
  editingId = null;
  $('formTitle').textContent = '➕ Thêm công việc';
  $('fTitle').value = '';
  $('fPriority').value = 'medium';
  $('fCategory').value = CATEGORIES[0];
  $('fDueDate').value = dateStr();
  $('fStatus').value = 'todo';
  $('fNotes').value = '';
  pendingSubtasks = [];
  renderSubtaskList();
  $('btnCancelEdit').style.display = 'none';
  $('btnDelete').style.display = 'none';
}

function renderSubtaskList() {
  $('subtaskList').innerHTML = pendingSubtasks.length
    ? pendingSubtasks.map((s, i) => `
      <li data-index="${i}">
        <input type="checkbox" ${s.done ? 'checked' : ''} data-action="toggle-sub" data-index="${i}">
        <span class="sub-text ${s.done ? 'done' : ''}">${escapeHtml(s.text)}</span>
        <button type="button" class="sub-del" data-action="del-sub" data-index="${i}">✕</button>
      </li>`).join('')
    : '<li class="empty">Chưa có subtask</li>';
  $('subtaskCount').textContent = pendingSubtasks.length;
  $('subtaskList').querySelectorAll('[data-action="toggle-sub"]').forEach(cb => {
    cb.addEventListener('change', e => {
      pendingSubtasks[Number(e.target.dataset.index)].done = e.target.checked;
      renderSubtaskList();
    });
  });
  $('subtaskList').querySelectorAll('[data-action="del-sub"]').forEach(btn => {
    btn.addEventListener('click', e => {
      pendingSubtasks.splice(Number(e.target.dataset.index), 1);
      renderSubtaskList();
    });
  });
}

function addSubtaskFromInput() {
  const text = $('fSubtask').value.trim();
  if (!text || pendingSubtasks.length >= 12) return;
  pendingSubtasks.push({ id: genId('s'), text, done: false });
  $('fSubtask').value = '';
  renderSubtaskList();
}

function submitForm(e) {
  e.preventDefault();
  const title = $('fTitle').value.trim();
  if (!title) { toast('Thiếu tiêu đề'); return; }
  const data = {
    title,
    priority: $('fPriority').value,
    category: $('fCategory').value,
    dueDate: $('fDueDate').value,
    status: $('fStatus').value,
    notes: $('fNotes').value,
    subtasks: pendingSubtasks.map(s => ({ id: s.id, text: s.text, done: s.done })),
  };
  if (editingId) {
    state = updateTask(state, editingId, data);
    toast('Đã cập nhật công việc 📋');
  } else {
    state = addTask(state, data);
    toast('Đã thêm công việc mới 📋');
  }
  save();
  clearForm();
  setView('board');
}

function deleteTaskClick() {
  if (!editingId) return;
  state = deleteTask(state, editingId);
  save();
  toast('Đã xóa công việc');
  clearForm();
  setView('board');
}

function downloadMarkdown(filename, content) {
  const blob = new Blob([content], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function exportAll() {
  const md = exportTasksMarkdown(state);
  if (!md) { toast('Không có công việc nào để xuất'); return; }
  downloadMarkdown(`task-flow-export-${new Date().toISOString().slice(0, 10)}.md`, md);
  toast('Đã xuất toàn bộ 📤');
}

function populateForms() {
  $('fCategory').innerHTML = CATEGORIES.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  populateForms();
  document.querySelectorAll('.tab').forEach(t => {
    t.addEventListener('click', () => {
      const view = t.dataset.view;
      if (view === 'add' && !editingId) clearForm();
      setView(view);
    });
  });
  $('searchInput').addEventListener('input', renderBoard);
  $('priorityFilter').addEventListener('change', renderBoard);
  $('categoryFilter').addEventListener('change', renderBoard);
  $('sortBy').addEventListener('change', renderBoard);
  $('taskForm').addEventListener('submit', submitForm);
  $('btnCancelEdit').addEventListener('click', () => { clearForm(); setView('board'); });
  $('btnDelete').addEventListener('click', deleteTaskClick);
  $('btnAddSubtask').addEventListener('click', addSubtaskFromInput);
  $('fSubtask').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addSubtaskFromInput(); } });
  $('btnExport').addEventListener('click', exportAll);
  renderDashboard();
});
