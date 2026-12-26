// TaskFlow — seed tasks
function relDate(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const SEED_TASKS = [
  {
    id: 't-1', title: 'Hoàn thành MVP dashboard', priority: 'high', status: 'doing', category: 'Dự án',
    dueDate: relDate(1), notes: 'Focus on core metrics',
    subtasks: [
      { id: 's-1', text: 'Wireframe', done: true },
      { id: 's-2', text: 'Implement layout', done: true },
      { id: 's-3', text: 'Polish colors', done: false },
    ],
    createdAt: '2026-12-20T08:00:00.000Z', updatedAt: '2026-12-26T09:00:00.000Z',
  },
  {
    id: 't-2', title: 'Đăng bài trên mạng xã hội', priority: 'medium', status: 'todo', category: 'Công việc',
    dueDate: relDate(0), notes: '',
    subtasks: [
      { id: 's-4', text: 'Viết caption', done: false },
      { id: 's-5', text: 'Chọn ảnh', done: false },
    ],
    createdAt: '2026-12-24T08:00:00.000Z', updatedAt: '2026-12-25T10:00:00.000Z',
  },
  {
    id: 't-3', title: 'Đọc sách Deep Work', priority: 'low', status: 'todo', category: 'Học tập',
    dueDate: relDate(6), notes: 'Tập trung vào phần 1',
    subtasks: [
      { id: 's-6', text: 'Đọc chương 1-3', done: false },
      { id: 's-7', text: 'Ghi chú takeaways', done: false },
    ],
    createdAt: '2026-12-18T08:00:00.000Z', updatedAt: '2026-12-20T09:00:00.000Z',
  },
  {
    id: 't-4', title: 'Tập gym 5 lần/tuần', priority: 'medium', status: 'doing', category: 'Sức khỏe',
    dueDate: relDate(2), notes: '',
    subtasks: [
      { id: 's-8', text: 'T2', done: true },
      { id: 's-9', text: 'T4', done: true },
      { id: 's-10', text: 'T6', done: false },
    ],
    createdAt: '2026-12-01T08:00:00.000Z', updatedAt: '2026-12-26T10:00:00.000Z',
  },
  {
    id: 't-5', title: 'Thanh toán hóa đơn', priority: 'high', status: 'done', category: 'Cá nhân',
    dueDate: relDate(-1), notes: '', subtasks: [],
    createdAt: '2026-12-15T08:00:00.000Z', updatedAt: '2026-12-25T08:00:00.000Z',
  },
  {
    id: 't-6', title: 'Review pull request', priority: 'medium', status: 'todo', category: 'Công việc',
    dueDate: relDate(0), notes: 'PR #42',
    subtasks: [
      { id: 's-11', text: 'Check code quality', done: false },
      { id: 's-12', text: 'Test locally', done: false },
    ],
    createdAt: '2026-12-25T08:00:00.000Z', updatedAt: '2026-12-25T14:00:00.000Z',
  },
  {
    id: 't-7', title: 'Mua quà cho sinh nhật bạn', priority: 'medium', status: 'todo', category: 'Cá nhân',
    dueDate: relDate(3), notes: '',
    subtasks: [
      { id: 's-13', text: 'Tìm quà ý tưởng', done: false },
      { id: 's-14', text: 'Mua trước', done: false },
    ],
    createdAt: '2026-12-23T08:00:00.000Z', updatedAt: '2026-12-23T10:00:00.000Z',
  },
];
