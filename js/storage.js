'use strict';

/* ---------- 1. KHÓA LƯU TRỮ ---------- */
const DB_KEYS = {
  transactions: 'unispace_transactions',
  categories:   'unispace_categories',
  budgets:      'unispace_budgets',
  events:       'unispace_events',
  tasks:        'unispace_tasks',
  groups:       'unispace_groups',
  notes:        'unispace_notes',
  wallets:      'unispace_wallets',
  defaultWallet:'unispace_default_wallet',
  user:         'unispace_user',
  theme:        'unispace_theme',
  seeded:       'unispace_seeded'
};

/* ---------- 2. HÀM TIỆN ÍCH CHUNG ---------- */

/** Tạo ID duy nhất cho mỗi bản ghi */
function uid() {
  return 'id_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/** Chống XSS khi hiển thị dữ liệu người dùng */
function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Định dạng số tiền: 35000 -> "35.000 ₫" */
function fmtMoney(n) {
  n = Number(n) || 0;
  return n.toLocaleString('vi-VN') + ' ₫';
}

/** Định dạng gọn: 2000000 -> "2tr", 35000 -> "35k" */
function fmtMoneyShort(n) {
  n = Number(n) || 0;
  if (Math.abs(n) >= 1000000) return (n / 1000000).toFixed(1).replace('.0', '') + 'tr';
  if (Math.abs(n) >= 1000) return Math.round(n / 1000) + 'k';
  return String(n);
}

/** Date -> 'YYYY-MM-DD' */
function toDateStr(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

/** Ngày hôm nay dạng 'YYYY-MM-DD' */
function todayStr() { return toDateStr(new Date()); }

/** 'YYYY-MM-DD' -> Date (giờ địa phương) */
function parseDateStr(str) {
  const parts = String(str).split('-').map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

/** Cộng/trừ số ngày vào chuỗi ngày 'YYYY-MM-DD' */
function addDaysStr(str, days) {
  const d = parseDateStr(str);
  d.setDate(d.getDate() + days);
  return toDateStr(d);
}

/** Lấy 'YYYY-MM' từ chuỗi ngày */
function monthStrOf(str) { return String(str).slice(0, 7); }

/** 'YYYY-MM-DD' -> 'dd/mm/yyyy' */
function fmtDateVi(str) {
  if (!str) return '';
  const p = String(str).split('-');
  return p[2] + '/' + p[1] + '/' + p[0];
}

/** Tên thứ tiếng Việt: 'Thứ 2' ... 'Chủ Nhật' */
function weekdayVi(str) {
  const names = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  return names[parseDateStr(str).getDay()];
}

/** 'YYYY-MM-DD' -> 'Thứ 2, 02/12/2026' */
function fmtDateFull(str) {
  return weekdayVi(str) + ', ' + fmtDateVi(str);
}

/* ---------- 3. THÔNG BÁO TOAST ---------- */
const ICON_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>';
const ICON_WARN  = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
const ICON_INFO  = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>';

/** Hiển thị thông báo góc phải màn hình. type: success | error | info */
function toast(message, type) {
  type = type || 'success';
  let box = document.querySelector('.toast-container');
  if (!box) {
    box = document.createElement('div');
    box.className = 'toast-container';
    document.body.appendChild(box);
  }
  const el = document.createElement('div');
  el.className = 'toast toast-' + type;
  const icon = type === 'error' ? ICON_WARN : (type === 'info' ? ICON_INFO : ICON_CHECK);
  el.innerHTML = '<span class="toast-icon">' + icon + '</span><span>' + escapeHtml(message) + '</span>';
  box.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 320); }, 3400);
}

/* ---------- 4. MODAL DÙNG CHUNG ---------- */
function showModal(id) {
  const m = document.getElementById(id);
  if (m) { m.classList.add('open'); document.body.style.overflow = 'hidden'; }
}
function hideModal(id) {
  const m = document.getElementById(id);
  if (m) { m.classList.remove('open'); document.body.style.overflow = ''; }
}
/** Đóng modal khi bấm vào vùng nền tối hoặc nút [data-close] */
document.addEventListener('click', function (e) {
  const overlay = e.target.closest('.modal-overlay');
  if (overlay && e.target === overlay) hideModal(overlay.id);
  const closer = e.target.closest('[data-close]');
  if (closer) {
    const ov = closer.closest('.modal-overlay');
    if (ov) hideModal(ov.id);
  }
});
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay.open').forEach(m => hideModal(m.id));
  }
});

/* ---------- 5. LỚP TRUY CẬP DỮ LIỆU (UniDB) ---------- */
const UniDB = {
  load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  },
  save(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
    // Báo cho các trang biết dữ liệu đã thay đổi để tự cập nhật giao diện
    window.dispatchEvent(new Event('unispace:change'));
  },

  getTransactions() { return this.load(DB_KEYS.transactions, []); },
  setTransactions(list) { this.save(DB_KEYS.transactions, list); },

  getCategories() { return this.load(DB_KEYS.categories, []); },
  setCategories(list) { this.save(DB_KEYS.categories, list); },

  getBudgets() { return this.load(DB_KEYS.budgets, []); },
  setBudgets(list) { this.save(DB_KEYS.budgets, list); },

  getEvents() { return this.load(DB_KEYS.events, []); },
  setEvents(list) { this.save(DB_KEYS.events, list); },

  getTasks() { return this.load(DB_KEYS.tasks, []); },
  setTasks(list) { this.save(DB_KEYS.tasks, list); },

  getGroups() { return this.load(DB_KEYS.groups, []); },
  setGroups(list) { this.save(DB_KEYS.groups, list); },

  getNotes() { return this.load(DB_KEYS.notes, []); },
  setNotes(list) { this.save(DB_KEYS.notes, list); },

  getWallets() {
    const stored = this.load(DB_KEYS.wallets, DEFAULT_WALLETS);
    const savedWallets = Array.isArray(stored) ? stored : DEFAULT_WALLETS;
    const transactionWallets = this.getTransactions().map(t => t.wallet).filter(Boolean);
    return Array.from(new Set(DEFAULT_WALLETS.concat(savedWallets, transactionWallets)));
  },
  setWallets(list) { this.save(DB_KEYS.wallets, list); },
  getDefaultWallet() {
    const selected = this.load(DB_KEYS.defaultWallet, DEFAULT_WALLETS[0]);
    const wallets = this.getWallets();
    return wallets.includes(selected) ? selected : wallets[0];
  },
  setDefaultWallet(wallet) {
    if (!this.getWallets().includes(wallet)) throw new Error('Default wallet must exist in the wallet list.');
    this.save(DB_KEYS.defaultWallet, wallet);
  },

  getUser() { return this.load(DB_KEYS.user, DEMO_USER); }
};

const DEFAULT_WALLETS = ['Ví tiền mặt', 'MBbank', 'Ví MoMo', 'Ví ZaloPay'];

function fillWalletSelect(select, selectedWallet) {
  if (!select) return;
  const wallets = UniDB.getWallets();
  const selected = selectedWallet || select.value || UniDB.getDefaultWallet();
  select.innerHTML = wallets.map(wallet =>
    '<option value="' + escapeHtml(wallet) + '">' + escapeHtml(wallet) + '</option>'
  ).join('');
  select.value = wallets.includes(selected) ? selected : UniDB.getDefaultWallet();
}

/* ---------- 6. HÀM THỐNG KÊ DÙNG CHUNG ---------- */

/** Tổng số dư = tổng thu - tổng chi (tất cả thời gian) */
function getBalance() {
  return UniDB.getTransactions().reduce(function (sum, t) {
    return sum + (t.type === 'income' ? Number(t.amount) : -Number(t.amount));
  }, 0);
}

/** Thống kê thu/chi của một tháng 'YYYY-MM' */
function getMonthStats(monthStr) {
  const txs = UniDB.getTransactions().filter(t => monthStrOf(t.date) === monthStr);
  let income = 0, expense = 0;
  txs.forEach(t => { if (t.type === 'income') income += Number(t.amount); else expense += Number(t.amount); });
  return { income: income, expense: expense, count: txs.length };
}

/** Tổng ngân sách tháng hiện tại và số tiền đã chi */
function getBudgetOverview(monthStr) {
  const budgets = UniDB.getBudgets().filter(b => b.month === monthStr);
  const totalLimit = budgets.reduce((s, b) => s + Number(b.limit), 0);
  const spent = UniDB.getTransactions()
    .filter(t => t.type === 'expense' && monthStrOf(t.date) === monthStr)
    .reduce((s, t) => s + Number(t.amount), 0);
  return { totalLimit: totalLimit, spent: spent, remaining: totalLimit - spent, budgets: budgets };
}

/** Tìm danh mục theo id */
function findCategory(id) {
  return UniDB.getCategories().find(c => c.id === id) || { name: 'Khác', color: '#A3A7C0', icon: '📦' };
}

/* ---------- 7. NGƯỜI DÙNG DEMO ---------- */
const DEMO_USER = {
  name: 'Student A',
  email: 'student.a@unispace.edu',
  initials: 'SA'
};

/* ---------- 8. DỮ LIỆU DEMO GIẢ LẬP ---------- */
/* Tất cả dữ liệu dưới đây là dữ liệu minh họa, không phải dữ liệu thật. */

function seedDemoData() {
  const today = todayStr();

  /* --- 8.1 Danh mục mặc định --- */
  const categories = [
    { id: 'c_food',       name: 'Ăn uống',        type: 'expense', color: '#D97368', icon: '🍜' },
    { id: 'c_study',      name: 'Học tập',        type: 'expense', color: '#5F6FDB', icon: '📚' },
    { id: 'c_shopping',   name: 'Mua sắm',        type: 'expense', color: '#C08A5E', icon: '🛍️' },
    { id: 'c_transport',  name: 'Di chuyển',      type: 'expense', color: '#6B9BD8', icon: '🛵' },
    { id: 'c_living',     name: 'Sinh hoạt phí',  type: 'expense', color: '#5FA88A', icon: '🏠' },
    { id: 'c_entertain',  name: 'Giải trí',       type: 'expense', color: '#B77A9A', icon: '🎮' },
    { id: 'c_health',     name: 'Sức khỏe',       type: 'expense', color: '#5C9C92', icon: '💊' },
    { id: 'c_bills',      name: 'Hóa đơn',        type: 'expense', color: '#D9A441', icon: '🧾' },
    { id: 'c_other_exp',  name: 'Khác',           type: 'expense', color: '#A3A7C0', icon: '📦' },
    { id: 'c_family',     name: 'Tiền gia đình',  type: 'income',  color: '#5FA88A', icon: '👨‍👩‍👧' },
    { id: 'c_salary',     name: 'Lương',          type: 'income',  color: '#5F6FDB', icon: '💼' },
    { id: 'c_parttime',   name: 'Làm thêm',       type: 'income',  color: '#C97C8A', icon: '☕' },
    { id: 'c_scholarship',name: 'Học bổng',       type: 'income',  color: '#D9A441', icon: '🎓' },
    { id: 'c_bonus',      name: 'Thưởng',         type: 'income',  color: '#C07A63', icon: '🎁' },
    { id: 'c_other_inc',  name: 'Khác',           type: 'income',  color: '#A3A7C0', icon: '📦' }
  ];

  /* --- 8.2 Giao dịch demo (ngày tính tương đối với hôm nay) --- */
  const firstOfMonth = today.slice(0, 8) + '01'; // Ngày 1 của tháng hiện tại
  function tx(name, amount, type, categoryId, daysAgo, wallet, note, tags) {
    return {
      id: uid(), name: name, amount: amount, type: type,
      date: addDaysStr(today, -daysAgo), categoryId: categoryId,
      wallet: wallet || 'Ví tiền mặt', note: note || '', tags: tags || []
    };
  }
  function txOn(name, amount, type, categoryId, dateStr, wallet, note, tags) {
    return {
      id: uid(), name: name, amount: amount, type: type,
      date: dateStr, categoryId: categoryId,
      wallet: wallet || 'Ví tiền mặt', note: note || '', tags: tags || []
    };
  }
  const transactions = [
    txOn('Học bổng học kỳ', 5000000, 'income', 'c_scholarship', firstOfMonth, 'MBbank', 'Học bổng khuyến khích học tập', ['học bổng']),
    txOn('Tiền gia đình gửi', 3000000, 'income', 'c_family', firstOfMonth, 'MBbank', 'Mẹ gửi tiền sinh hoạt', ['gia đình']),
    tx('Tiền làm thêm', 2000000, 'income', 'c_parttime', 1, 'Ví MoMo', 'Lương làm thêm tháng này', ['làm thêm']),
    tx('Thưởng làm thêm', 300000, 'income', 'c_bonus', 0, 'Ví MoMo', 'Thưởng doanh số', ['làm thêm']),
    tx('Ăn sáng', 25000, 'expense', 'c_food', 0, 'Ví tiền mặt', 'Phở bò buổi sáng', ['ăn sáng']),
    tx('Ăn trưa', 35000, 'expense', 'c_food', 0, 'Ví tiền mặt', 'Cơm văn phòng', []),
    tx('Mua tài liệu', 120000, 'expense', 'c_study', 1, 'MBbank', 'Giáo trình Thiết kế Web', ['học tập']),
    tx('Cà phê với bạn', 29000, 'expense', 'c_food', 1, 'Ví MoMo', 'Trà sữa trân châu', ['bạn bè']),
    tx('Đi chơi', 150000, 'expense', 'c_entertain', 2, 'Ví tiền mặt', 'Xem phim + ăn tối', ['bạn bè']),
    tx('Xăng xe', 50000, 'expense', 'c_transport', 3, 'Ví tiền mặt', 'Đổ đầy bình', []),
    tx('Mua sách lập trình', 180000, 'expense', 'c_study', 4, 'MBbank', 'Sách JavaScript nâng cao', ['học tập']),
    tx('Tiền điện nước', 320000, 'expense', 'c_bills', 6, 'MBbank', 'Hóa đơn tháng trước', ['sinh hoạt']),
    tx('Xem phim', 90000, 'expense', 'c_entertain', 7, 'Ví MoMo', 'Phim cuối tuần', ['bạn bè']),
    tx('Ăn tối cùng lớp', 120000, 'expense', 'c_food', 8, 'Ví tiền mặt', 'Chia tiền nhóm', ['bạn bè']),
    tx('Mua đồ dùng học tập', 85000, 'expense', 'c_shopping', 9, 'MBbank', 'Bút, sổ, balo', ['học tập']),
    tx('Khám răng', 250000, 'expense', 'c_health', 11, 'MBbank', 'Cạo vôi răng định kỳ', ['sức khỏe']),
    tx('Mua áo thun', 199000, 'expense', 'c_shopping', 13, 'Ví MoMo', 'Áo thun mới', []),
    tx('Ăn sáng', 20000, 'expense', 'c_food', 14, 'Ví tiền mặt', '', [])
  ];

  /* --- 8.3 Lịch học demo: sinh các buổi học hằng tuần --- */
  const classDefs = [
    { title: 'Web Design',     weekday: 1, start: '07:00', end: '10:00', type: 'study', color: '#5F6FDB', location: 'Phòng B2-305', desc: 'Học lý thuyết + thực hành' },
    { title: 'Môn ABC',        weekday: 2, start: '13:00', end: '16:00', type: 'study', color: '#5FA88A', location: 'Phòng A1-102', desc: 'Môn chuyên ngành' },
    { title: 'Môn XYZ',        weekday: 3, start: '09:00', end: '11:00', type: 'study', color: '#C97C8A', location: 'Phòng C3-201', desc: 'Môn cơ sở' },
    { title: 'Môn DEF',        weekday: 4, start: '13:00', end: '15:00', type: 'study', color: '#6B9BD8', location: 'Phòng A2-204', desc: 'Môn tự chọn' },
    { title: 'Lab Web Design', weekday: 5, start: '09:00', end: '11:00', type: 'study', color: '#C07A63', location: 'Phòng Lab 1', desc: 'Thực hành nhóm' }
  ];
  const events = [];
  // Sinh buổi học từ 2 tuần trước đến 10 tuần sau
  const thisMonday = addDaysStr(today, -(parseDateStr(today).getDay() + 6) % 7);
  for (let week = -2; week <= 10; week++) {
    classDefs.forEach(function (cls) {
      const date = addDaysStr(thisMonday, week * 7 + (cls.weekday - 1));
      events.push({
        id: uid(), title: cls.title, date: date, start: cls.start, end: cls.end,
        type: cls.type, color: cls.color, location: cls.location, desc: cls.desc,
        allDay: false, reminder: '15m', seriesId: 'series_' + cls.title
      });
    });
  }
  // Thêm vài sự kiện một lần
  events.push(
    { id: uid(), title: 'Nộp báo cáo đồ án', date: addDaysStr(today, 3), start: '23:59', end: '23:59', type: 'deadline', color: '#C07A63', location: 'Nộp online', desc: 'Báo cáo giai đoạn 1', allDay: false, reminder: '1d' },
    { id: uid(), title: 'Họp nhóm đồ án', date: addDaysStr(today, 2), start: '14:00', end: '16:00', type: 'group', color: '#D9A441', location: 'Thư viện', desc: 'Chia việc làm slide', allDay: false, reminder: '30m' },
    { id: uid(), title: 'Làm thêm tại quán cà phê', date: addDaysStr(today, 1), start: '18:00', end: '22:00', type: 'work', color: '#5C9C92', location: 'Quán cà phê gần trường', desc: 'Ca tối', allDay: false, reminder: '1h' },
    { id: uid(), title: 'Khám sức khỏe định kỳ', date: addDaysStr(today, 5), start: '09:00', end: '10:00', type: 'personal', color: '#B77A9A', location: 'Trạm y tế trường', desc: 'Mang theo thẻ BHYT', allDay: false, reminder: '1d' },
    { id: uid(), title: 'Sinh nhật bạn thân', date: addDaysStr(today, 7), start: '19:00', end: '21:00', type: 'fun', color: '#C97C8A', location: 'Quán nướng', desc: 'Đặt bàn trước', allDay: false, reminder: '1d' }
  );

  /* --- 8.4 Công việc demo --- */
  const tasks = [
    { id: uid(), title: 'Hoàn thành bài tập Web Design', deadline: addDaysStr(today, 2), priority: 'high', done: false, subject: 'Web Design' },
    { id: uid(), title: 'Nộp báo cáo đồ án nhóm', deadline: addDaysStr(today, 3), priority: 'high', done: false, subject: 'Đồ án' },
    { id: uid(), title: 'Ôn thi Môn ABC', deadline: addDaysStr(today, 4), priority: 'medium', done: false, subject: 'Môn ABC' },
    { id: uid(), title: 'Chuẩn bị slide thuyết trình', deadline: addDaysStr(today, 6), priority: 'medium', done: false, subject: 'Môn DEF' },
    { id: uid(), title: 'Đọc chương 5 sách XYZ', deadline: addDaysStr(today, -1), priority: 'low', done: true, subject: 'Môn XYZ' },
    { id: uid(), title: 'Đăng ký môn học kỳ sau', deadline: addDaysStr(today, 8), priority: 'low', done: false, subject: 'Học vụ' }
  ];

  /* --- 8.5 Ngân sách tháng hiện tại --- */
  const thisMonth = monthStrOf(today);
  const budgets = [
    { id: uid(), month: thisMonth, categoryId: 'c_food', limit: 1500000 },
    { id: uid(), month: thisMonth, categoryId: 'c_study', limit: 800000 },
    { id: uid(), month: thisMonth, categoryId: 'c_entertain', limit: 600000 },
    { id: uid(), month: thisMonth, categoryId: 'c_shopping', limit: 1000000 }
  ];

  /* --- 8.6 Nhóm chia tiền demo --- */
  const groups = [{
    id: uid(), name: 'Nhóm đồ án Web',
    members: ['Student A', 'Minh Anh', 'Tuấn Kiệt', 'Phương Linh'],
    expenses: [
      { id: uid(), title: 'Mua domain & hosting', amount: 500000, payer: 'Student A', splitMode: 'equal', shares: { 'Student A': 125000, 'Minh Anh': 125000, 'Tuấn Kiệt': 125000, 'Phương Linh': 125000 }, date: addDaysStr(today, 2) },
      { id: uid(), title: 'In ấn poster', amount: 200000, payer: 'Minh Anh', splitMode: 'equal', shares: { 'Student A': 50000, 'Minh Anh': 50000, 'Tuấn Kiệt': 50000, 'Phương Linh': 50000 }, date: addDaysStr(today, 1) }
    ]
  }];

  /* --- 8.7 Ghi chú demo --- */
  const notes = [
    { id: uid(), title: 'Ý tưởng đồ án', content: 'Thêm tính năng nhắc deadline qua toast. Làm phần thống kê chi tiêu theo tuần cho đẹp.', color: '#FFE9F1', createdAt: addDaysStr(today, -2) },
    { id: uid(), title: 'Công thức cần nhớ', content: 'k = 1.000đ, tr = 1.000.000đ. UniBot hiểu: "Ăn trưa 35k #ăn uống".', color: '#EFEAFF', createdAt: addDaysStr(today, -5) }
  ];

  /* --- Lưu tất cả vào localStorage --- */
  UniDB.setTransactions(transactions);
  UniDB.setCategories(categories);
  UniDB.setBudgets(budgets);
  UniDB.setEvents(events);
  UniDB.setTasks(tasks);
  UniDB.setGroups(groups);
  UniDB.setNotes(notes);
  UniDB.setWallets(DEFAULT_WALLETS);
  UniDB.setDefaultWallet(DEFAULT_WALLETS[0]);
  localStorage.setItem(DB_KEYS.user, JSON.stringify(DEMO_USER));
  localStorage.setItem(DB_KEYS.seeded, '1');
}

/** Khôi phục dữ liệu demo ban đầu (nút Reset Demo Data) */
function resetDemoData() {
  localStorage.removeItem(DB_KEYS.seeded);
  seedDemoData();
  window.dispatchEvent(new Event('unispace:change'));
  toast('Đã khôi phục dữ liệu demo ban đầu!');
}

/** Chạy khi tải trang: nếu chưa có dữ liệu thì seed dữ liệu demo */
(function initStorage() {
  if (!localStorage.getItem(DB_KEYS.seeded)) seedDemoData();
})();
