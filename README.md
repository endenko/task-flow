# 📋 TaskFlow

**Kanban task manager** — subtasks, priorities, due dates, drag-and-drop.

## Tính năng

### 📊 Tổng quan
- 4 stat cards: tổng / đang làm / quá hạn / hôm nay
- Phân rã: độ ưu tiên + theo danh mục

### 🗂️ Board
- 3 cột: Cần làm → Đang làm → Hoàn thành
- Kéo thả thẻ task giữa các cột (drag & drop)
- Cards: tiêu đề, priority, danh mục, deadline (cảnh báo quá hạn), progress subtasks, ghi chú
- Tìm kiếm + lọc theo độ ưu tiên/danh mục + sắp xếp

### ✏️ Tạo/Sửa
- Form: tiêu đề, priority, danh mục, deadline, status, ghi chú
- Subtask list: thêm / xóa / tick (progress auto-tính)
- Edit + delete

## Cấu trúc
```
task-flow/
├── index.html        # SPA 3 views (Dashboard / Board / Form)
├── style.css         # Design system (indigo SaaS theme)
├── app.js            # State, kanban render, DnD, CRUD
├── js/
│   ├── utils.js      # Pure helpers (normalize, filter, stats)
│   └── data.js       # Seed tasks (relative dates)
├── tests/            # 29 tests (node:test)
├── package.json
├── LICENSE
├── .gitignore
└── README.md
```

## Chạy test
```bash
npm test
```

**29 tests pass** ✓

## Dữ liệu localStorage
Key `task-flow:state:v1` — JSON: `{ version, tasks[] }`.

## License
MIT — xem file [LICENSE](./LICENSE).
