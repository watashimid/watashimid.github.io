'use strict';

/* ---------- 1. BIẾN TRẠNG THÁI TRANG ---------- */
let txFormType = 'expense';        // Loại giao dịch trong form
let catFormColor = '#5F6FDB';      // Màu danh mục đang chọn
let catViewType = 'expense';       // Tab danh mục đang xem
let activeGroupId = null;          // Nhóm đang mở chi tiết
let pendingImport = null;          // Dữ liệu import đang chờ xác nhận
let charts = {};                   // Các biểu đồ Chart.js đang hiển thị

const CAT_COLORS = ['#D97368', '#5F6FDB', '#C08A5E', '#6B9BD8', '#5FA88A', '#B77A9A', '#5C9C92', '#D9A441', '#C07A63', '#A3A7C0'];

function renderWallets() {
  const wallets = UniDB.getWallets();
  const transactions = UniDB.getTransactions();
  const defaultWallet = UniDB.getDefaultWallet();
  fillWalletSelect(document.getElementById('txWallet'));
  document.getElementById('walletList').innerHTML = wallets.map(wallet => {
    const balance = transactions
      .filter(t => (t.wallet || 'Ví tiền mặt') === wallet)
      .reduce((sum, t) => sum + (t.type === 'income' ? Number(t.amount) : -Number(t.amount)), 0);
    const isDefault = wallet === defaultWallet;
    return '<article class="card wallet-card' + (isDefault ? ' is-default' : '') + '">' +
      '<div class="wallet-card-heading"><h3>' + escapeHtml(wallet) + '</h3>' +
      (isDefault ? '<span class="wallet-default-label" data-i18n>Ví mặc định</span>' : '') + '</div>' +
      '<span class="wallet-balance-label" data-i18n>Số dư</span>' +
      '<strong class="wallet-balance">' + fmtMoney(balance) + '</strong>' +
      (isDefault ? '' : '<button class="btn btn-primary btn-sm" type="button" data-wallet-default="' + escapeHtml(wallet) + '"><span data-i18n>Đặt làm mặc định</span></button>') +
      '</article>';
  }).join('');
}

function addWallet() {
  const input = document.getElementById('walletName');
  const name = input.value.trim();
  if (!name) {
    toast('Vui lòng nhập tên ví.', 'error');
    return;
  }
  if (UniDB.getWallets().some(wallet => wallet.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    toast('Ví này đã tồn tại.', 'error');
    return;
  }
  UniDB.setWallets(UniDB.getWallets().concat(name));
  input.value = '';
  toast('Đã thêm ví.');
}

/* ---------- 2. TỔNG QUAN TÀI CHÍNH ---------- */
function renderOverview() {
  const txs = UniDB.getTransactions();
  const today = todayStr();
  const month = monthStrOf(today);
  const monthStats = getMonthStats(month);
  const budget = getBudgetOverview(month);

  const totalIncome = txs.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
  const totalExpense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
  const spentToday = txs.filter(t => t.type === 'expense' && t.date === today).reduce((s, t) => s + Number(t.amount), 0);
  const spentWeek = txs.filter(t => t.type === 'expense' && t.date >= addDaysStr(today, -6)).reduce((s, t) => s + Number(t.amount), 0);

  document.getElementById('ovBalance').textContent = fmtMoney(getBalance());
  document.getElementById('ovIncome').textContent = fmtMoney(monthStats.income);
  document.getElementById('ovExpense').textContent = fmtMoney(monthStats.expense);
  document.getElementById('ovToday').textContent = fmtMoney(spentToday);
  document.getElementById('ovWeek').textContent = fmtMoney(spentWeek);
  document.getElementById('ovMonth').textContent = fmtMoney(monthStats.expense);
  document.getElementById('ovBudget').textContent = fmtMoney(budget.remaining);
  document.getElementById('ovMonthSub').textContent = 'Tháng ' + month.slice(5, 7) + '/' + month.slice(0, 4);
  document.getElementById('ovBudgetSub').textContent = budget.totalLimit ? ('Đã dùng ' + fmtMoneyShort(budget.spent) + ' / ' + fmtMoneyShort(budget.totalLimit)) : 'Chưa đặt ngân sách';

  // Danh mục chi tiêu nhiều nhất (tháng này)
  const byCat = {};
  txs.filter(t => t.type === 'expense' && monthStrOf(t.date) === month).forEach(t => {
    byCat[t.categoryId] = (byCat[t.categoryId] || 0) + Number(t.amount);
  });
  const topEntry = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
  if (topEntry) {
    const cat = findCategory(topEntry[0]);
    document.getElementById('ovTopCat').textContent = cat.icon + ' ' + cat.name;
    document.getElementById('ovTopCatSub').textContent = fmtMoney(topEntry[1]) + ' tháng này';
  } else {
    document.getElementById('ovTopCat').textContent = '—';
    document.getElementById('ovTopCatSub').textContent = 'Chưa có chi tiêu';
  }

  // Cảnh báo tiêu mạnh tay hôm nay
  if (spentToday >= 200000) {
    setTimeout(() => toast('Hôm nay tiêu hơi mạnh tay rồi đó! Cẩn thận ngân sách nhé.', 'info'), 600);
  }
}

/* ---------- 3. QUẢN LÝ GIAO DỊCH ---------- */
function getFilteredTransactions() {
  const search = document.getElementById('txSearch').value.trim().toLowerCase();
  const type = document.getElementById('txTypeFilter').value;
  const cat = document.getElementById('txCatFilter').value;
  const time = document.getElementById('txTimeFilter').value;
  const today = todayStr();

  return UniDB.getTransactions()
    .filter(t => {
      if (type !== 'all' && t.type !== type) return false;
      if (cat !== 'all' && t.categoryId !== cat) return false;
      if (time === 'today' && t.date !== today) return false;
      if (time === 'week' && t.date < addDaysStr(today, -6)) return false;
      if (time === 'month' && monthStrOf(t.date) !== monthStrOf(today)) return false;
      if (time === 'year' && t.date.slice(0, 4) !== today.slice(0, 4)) return false;
      if (search) {
        const c = findCategory(t.categoryId);
        const haystack = (t.name + ' ' + (t.note || '') + ' ' + c.name + ' ' + (t.tags || []).join(' ')).toLowerCase();
        if (!haystack.includes(search)) return false;
      }
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

function renderTransactions() {
  const list = getFilteredTransactions();
  const box = document.getElementById('txList');

  // Tóm tắt kết quả lọc
  const inc = list.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
  const exp = list.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
  document.getElementById('txSummary').innerHTML =
    '<span>📋 <b>' + list.length + '</b> giao dịch</span>' +
    '<span>Thu: <b class="text-income">' + fmtMoney(inc) + '</b></span>' +
    '<span>Chi: <b class="text-expense">' + fmtMoney(exp) + '</b></span>' +
    '<span>Ròng: <b>' + fmtMoney(inc - exp) + '</b></span>';

  if (!list.length) {
    box.innerHTML = '<div class="empty-state"><div class="empty-emoji">🧾</div><h4>Không tìm thấy giao dịch</h4><p>Thử thay đổi bộ lọc hoặc thêm giao dịch mới nhé!</p></div>';
    return;
  }

  box.innerHTML = list.map(t => {
    const cat = findCategory(t.categoryId);
    const sign = t.type === 'income' ? '+' : '−';
    const cls = t.type === 'income' ? 'text-income' : 'text-expense';
    const tags = (t.tags || []).map(tag => '<span class="badge">' + escapeHtml(tag) + '</span>').join('');
    return '<div class="tx-item">' +
      '<span class="tx-icon" style="background:' + cat.color + '22">' + cat.icon + '</span>' +
      '<div class="tx-info"><div class="tx-name">' + escapeHtml(t.name) + '</div>' +
      '<div class="tx-meta">' + cat.name + ' • ' + fmtDateVi(t.date) + ' • ' + escapeHtml(t.wallet || '') + '</div>' +
      (tags ? '<div class="tx-tags">' + tags + '</div>' : '') + '</div>' +
      '<span class="tx-amount ' + cls + '">' + sign + fmtMoney(t.amount) + '</span>' +
      '<div class="tx-actions">' +
        '<button class="mini-btn" data-tx-detail="' + t.id + '" title="Xem chi tiết"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg></button>' +
        '<button class="mini-btn" data-tx-edit="' + t.id + '" title="Chỉnh sửa"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/></svg></button>' +
        '<button class="mini-btn" data-tx-copy="' + t.id + '" title="Sao chép"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></button>' +
        '<button class="mini-btn danger" data-tx-del="' + t.id + '" title="Xóa"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>' +
      '</div></div>';
  }).join('');

  // Gắn sự kiện cho các nút thao tác
  box.querySelectorAll('[data-tx-detail]').forEach(b => b.addEventListener('click', () => showTxDetail(b.dataset.txDetail)));
  box.querySelectorAll('[data-tx-edit]').forEach(b => b.addEventListener('click', () => openTxModal(b.dataset.txEdit)));
  box.querySelectorAll('[data-tx-copy]').forEach(b => b.addEventListener('click', () => duplicateTx(b.dataset.txCopy)));
  box.querySelectorAll('[data-tx-del]').forEach(b => b.addEventListener('click', () => deleteTx(b.dataset.txDel)));
}

function fillTxCategorySelect() {
  const cats = UniDB.getCategories().filter(c => c.type === txFormType);
  document.getElementById('txCategory').innerHTML =
    cats.map(c => '<option value="' + c.id + '">' + c.icon + ' ' + escapeHtml(c.name) + '</option>').join('');
}

function setTxFormType(type) {
  txFormType = type;
  document.getElementById('txTypeExpense').className = 'type-btn' + (type === 'expense' ? ' active-expense' : '');
  document.getElementById('txTypeIncome').className = 'type-btn' + (type === 'income' ? ' active-income' : '');
  fillTxCategorySelect();
}

function openTxModal(txId) {
  const form = document.getElementById('txForm');
  form.reset();
  fillWalletSelect(document.getElementById('txWallet'), UniDB.getDefaultWallet());
  document.getElementById('txId').value = '';
  document.getElementById('txDate').value = todayStr();
  document.getElementById('txModalTitle').textContent = 'Thêm giao dịch';
  setTxFormType('expense');
  if (txId) {
    const t = UniDB.getTransactions().find(x => x.id === txId);
    if (!t) return;
    document.getElementById('txModalTitle').textContent = 'Chỉnh sửa giao dịch';
    document.getElementById('txId').value = t.id;
    document.getElementById('txName').value = t.name;
    document.getElementById('txAmount').value = t.amount;
    document.getElementById('txDate').value = t.date;
    document.getElementById('txWallet').value = t.wallet || UniDB.getDefaultWallet();
    document.getElementById('txNote').value = t.note || '';
    document.getElementById('txTags').value = (t.tags || []).join(', ');
    setTxFormType(t.type);
    document.getElementById('txCategory').value = t.categoryId;
  }
  showModal('txModal');
}

function saveTx() {
  const name = document.getElementById('txName').value.trim();
  const amount = Number(document.getElementById('txAmount').value);
  const date = document.getElementById('txDate').value;
  if (!name || !amount || amount <= 0 || !date) { toast('Vui lòng điền đủ tên, số tiền hợp lệ và ngày!', 'error'); return; }
  const tags = document.getElementById('txTags').value.split(',').map(s => s.trim()).filter(Boolean);
  const data = {
    name: name, amount: amount, type: txFormType, date: date,
    categoryId: document.getElementById('txCategory').value,
    wallet: document.getElementById('txWallet').value,
    note: document.getElementById('txNote').value.trim(), tags: tags
  };
  const txs = UniDB.getTransactions();
  const id = document.getElementById('txId').value;
  if (id) {
    const t = txs.find(x => x.id === id);
    if (t) Object.assign(t, data);
    toast('Đã cập nhật giao dịch!');
  } else {
    txs.push(Object.assign({ id: uid() }, data));
    toast(txFormType === 'income' ? 'Yay! Đã thêm khoản thu mới.' : 'Đã thêm giao dịch chi tiêu.');
  }
  UniDB.setTransactions(txs);
  hideModal('txModal');
}

function deleteTx(id) {
  if (!confirm('Xóa giao dịch này?')) return;
  UniDB.setTransactions(UniDB.getTransactions().filter(t => t.id !== id));
  toast('Đã xóa giao dịch.');
}

function duplicateTx(id) {
  const txs = UniDB.getTransactions();
  const t = txs.find(x => x.id === id);
  if (!t) return;
  const copy = JSON.parse(JSON.stringify(t));
  copy.id = uid();
  copy.name = t.name + ' (bản sao)';
  txs.push(copy);
  UniDB.setTransactions(txs);
  toast('Đã sao chép giao dịch.');
}

function showTxDetail(id) {
  const t = UniDB.getTransactions().find(x => x.id === id);
  if (!t) return;
  const cat = findCategory(t.categoryId);
  const rows = [
    ['Tên giao dịch', t.name],
    ['Số tiền', (t.type === 'income' ? '+' : '−') + fmtMoney(t.amount)],
    ['Loại', t.type === 'income' ? 'Thu nhập' : 'Chi tiêu'],
    ['Danh mục', cat.icon + ' ' + cat.name],
    ['Ngày', fmtDateFull(t.date)],
    ['Ví / Tài khoản', t.wallet || '—'],
    ['Ghi chú', t.note || '—'],
    ['Tags', (t.tags || []).join(', ') || '—']
  ];
  document.getElementById('txDetailBody').innerHTML =
    '<div style="text-align:center;margin-bottom:16px"><span class="tx-icon" style="width:60px;height:60px;font-size:28px;background:' + cat.color + '22;display:inline-grid">' + cat.icon + '</span></div>' +
    rows.map(r => '<div class="pv-row" style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px dashed var(--border)"><span class="text-soft">' + r[0] + '</span><b>' + escapeHtml(String(r[1])) + '</b></div>').join('');
  showModal('txDetailModal');
}

/* ---------- 4. QUẢN LÝ NGÂN SÁCH ---------- */
function renderBudgets() {
  const month = document.getElementById('budgetMonth').value || monthStrOf(todayStr());
  const budgets = UniDB.getBudgets().filter(b => b.month === month);
  const txs = UniDB.getTransactions().filter(t => t.type === 'expense' && monthStrOf(t.date) === month);

  const totalLimit = budgets.reduce((s, b) => s + Number(b.limit), 0);
  const totalSpent = txs.reduce((s, t) => s + Number(t.amount), 0);
  document.getElementById('budgetOverview').innerHTML =
    '<div class="bo-item"><span class="stat-label">Tổng ngân sách</span><b>' + fmtMoney(totalLimit) + '</b></div>' +
    '<div class="bo-item"><span class="stat-label">Đã chi</span><b class="text-expense">' + fmtMoney(totalSpent) + '</b></div>' +
    '<div class="bo-item"><span class="stat-label">Còn lại</span><b class="text-primary">' + fmtMoney(totalLimit - totalSpent) + '</b></div>';

  const box = document.getElementById('budgetList');
  if (!budgets.length) {
    box.innerHTML = '<div class="empty-state"><div class="empty-emoji">🎯</div><h4>Chưa đặt ngân sách tháng này</h4><p>Bấm "Thêm ngân sách" để đặt giới hạn chi tiêu cho từng danh mục.</p></div>';
    return;
  }
  box.innerHTML = budgets.map(b => {
    const cat = findCategory(b.categoryId);
    const spent = txs.filter(t => t.categoryId === b.categoryId).reduce((s, t) => s + Number(t.amount), 0);
    const pct = b.limit ? Math.min(100, Math.round(spent / b.limit * 100)) : 0;
    const barCls = pct >= 100 ? 'danger' : pct >= 80 ? '' : 'success';
    let warn = '';
    if (pct >= 100) warn = '<div class="budget-warn over">⚠️ Đã vượt ngân sách ' + fmtMoney(spent - b.limit) + '!</div>';
    else if (pct >= 80) warn = '<div class="budget-warn">⚠️ Gần vượt ngân sách rồi đó — cẩn thận nhé!</div>';
    return '<div class="budget-item">' +
      '<span class="tx-icon" style="background:' + cat.color + '22">' + cat.icon + '</span>' +
      '<div class="budget-info"><div class="budget-name">' + escapeHtml(cat.name) + ' <span class="badge">' + pct + '%</span></div>' +
      '<div class="progress budget-bar"><div class="progress-bar ' + barCls + '" style="width:' + pct + '%"></div></div>' +
      '<div class="budget-nums">Đã chi <b>' + fmtMoney(spent) + '</b> / ' + fmtMoney(b.limit) + '</div>' + warn + '</div>' +
      '<button class="mini-btn" data-budget-edit="' + b.id + '" title="Sửa"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/></svg></button>' +
      '<button class="mini-btn danger" data-budget-del="' + b.id + '" title="Xóa"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>' +
      '</div>';
  }).join('');

  box.querySelectorAll('[data-budget-edit]').forEach(btn => btn.addEventListener('click', () => openBudgetModal(btn.dataset.budgetEdit)));
  box.querySelectorAll('[data-budget-del]').forEach(btn => btn.addEventListener('click', () => {
    if (confirm('Xóa ngân sách này?')) {
      UniDB.setBudgets(UniDB.getBudgets().filter(b => b.id !== btn.dataset.budgetDel));
      toast('Đã xóa ngân sách.');
    }
  }));
}

function openBudgetModal(budgetId) {
  const form = document.getElementById('budgetForm');
  form.reset();
  document.getElementById('budgetId').value = '';
  document.getElementById('budgetModalTitle').textContent = 'Thêm ngân sách';
  const expCats = UniDB.getCategories().filter(c => c.type === 'expense');
  document.getElementById('budgetCategory').innerHTML =
    expCats.map(c => '<option value="' + c.id + '">' + c.icon + ' ' + escapeHtml(c.name) + '</option>').join('');
  document.getElementById('budgetMonthInput').value = document.getElementById('budgetMonth').value || monthStrOf(todayStr());
  if (budgetId) {
    const b = UniDB.getBudgets().find(x => x.id === budgetId);
    if (!b) return;
    document.getElementById('budgetModalTitle').textContent = 'Chỉnh sửa ngân sách';
    document.getElementById('budgetId').value = b.id;
    document.getElementById('budgetMonthInput').value = b.month;
    document.getElementById('budgetCategory').value = b.categoryId;
    document.getElementById('budgetLimit').value = b.limit;
  }
  showModal('budgetModal');
}

function saveBudget() {
  const month = document.getElementById('budgetMonthInput').value;
  const categoryId = document.getElementById('budgetCategory').value;
  const limit = Number(document.getElementById('budgetLimit').value);
  if (!month || !categoryId || !limit || limit <= 0) { toast('Vui lòng điền đủ thông tin ngân sách!', 'error'); return; }
  const budgets = UniDB.getBudgets();
  const id = document.getElementById('budgetId').value;
  // Tránh trùng ngân sách cùng tháng + danh mục
  const dup = budgets.find(b => b.month === month && b.categoryId === categoryId && b.id !== id);
  if (dup) { toast('Đã có ngân sách cho danh mục này trong tháng. Hãy sửa ngân sách cũ.', 'error'); return; }
  if (id) {
    const b = budgets.find(x => x.id === id);
    if (b) { b.month = month; b.categoryId = categoryId; b.limit = limit; }
    toast('Đã cập nhật ngân sách!');
  } else {
    budgets.push({ id: uid(), month: month, categoryId: categoryId, limit: limit });
    toast('Yay! Đã đặt ngân sách mới.');
  }
  UniDB.setBudgets(budgets);
  document.getElementById('budgetMonth').value = month;
  hideModal('budgetModal');
}

/* ---------- 5. QUẢN LÝ DANH MỤC ---------- */
function renderCategories() {
  const cats = UniDB.getCategories().filter(c => c.type === catViewType);
  const txs = UniDB.getTransactions();
  const box = document.getElementById('catGrid');
  if (!cats.length) {
    box.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><div class="empty-emoji">🏷️</div><h4>Chưa có danh mục</h4><p>Thêm danh mục đầu tiên của bạn nhé!</p></div>';
    return;
  }
  box.innerHTML = cats.map(c => {
    const count = txs.filter(t => t.categoryId === c.id).length;
    return '<div class="cat-card">' +
      '<span class="tx-icon" style="background:' + c.color + '22">' + c.icon + '</span>' +
      '<div style="flex:1;min-width:0"><div class="cat-name">' + escapeHtml(c.name) + '</div><div class="cat-count">' + count + ' giao dịch</div></div>' +
      '<button class="mini-btn" data-cat-edit="' + c.id + '" title="Sửa"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/></svg></button>' +
      '<button class="mini-btn danger" data-cat-del="' + c.id + '" title="Xóa"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>' +
      '</div>';
  }).join('');

  box.querySelectorAll('[data-cat-edit]').forEach(b => b.addEventListener('click', () => openCatModal(b.dataset.catEdit)));
  box.querySelectorAll('[data-cat-del]').forEach(b => b.addEventListener('click', () => deleteCategory(b.dataset.catDel)));
}

function buildCatColors() {
  const box = document.getElementById('catColors');
  box.innerHTML = CAT_COLORS.map(c =>
    '<button type="button" class="color-dot' + (c === catFormColor ? ' selected' : '') + '" data-color="' + c + '" style="background:' + c + '"></button>'
  ).join('');
  box.querySelectorAll('.color-dot').forEach(dot => dot.addEventListener('click', () => {
    catFormColor = dot.dataset.color;
    box.querySelectorAll('.color-dot').forEach(d => d.classList.toggle('selected', d === dot));
  }));
}

function openCatModal(catId) {
  const form = document.getElementById('catForm');
  form.reset();
  document.getElementById('catId').value = '';
  document.getElementById('catModalTitle').textContent = 'Thêm danh mục';
  catFormColor = CAT_COLORS[0];
  document.getElementById('catIcon').value = '📦';
  if (catId) {
    const c = UniDB.getCategories().find(x => x.id === catId);
    if (!c) return;
    document.getElementById('catModalTitle').textContent = 'Chỉnh sửa danh mục';
    document.getElementById('catId').value = c.id;
    document.getElementById('catName').value = c.name;
    document.getElementById('catType').value = c.type;
    document.getElementById('catIcon').value = c.icon;
    catFormColor = c.color;
  }
  buildCatColors();
  showModal('catModal');
}

function saveCategory() {
  const name = document.getElementById('catName').value.trim();
  if (!name) { toast('Vui lòng nhập tên danh mục!', 'error'); return; }
  const data = {
    name: name, type: document.getElementById('catType').value,
    icon: document.getElementById('catIcon').value || '📦', color: catFormColor
  };
  const cats = UniDB.getCategories();
  const id = document.getElementById('catId').value;
  if (id) {
    const c = cats.find(x => x.id === id);
    if (c) Object.assign(c, data);
    toast('Đã cập nhật danh mục!');
  } else {
    cats.push(Object.assign({ id: uid() }, data));
    toast('Yay! Đã thêm danh mục mới.');
  }
  UniDB.setCategories(cats);
  hideModal('catModal');
}

function deleteCategory(id) {
  const used = UniDB.getTransactions().some(t => t.categoryId === id);
  if (used) { toast('Không thể xóa danh mục đang có giao dịch. Hãy đổi danh mục của các giao dịch trước.', 'error'); return; }
  if (!confirm('Xóa danh mục này?')) return;
  UniDB.setCategories(UniDB.getCategories().filter(c => c.id !== id));
  toast('Đã xóa danh mục.');
}

/* ---------- 6. GROUP EXPENSE — CHIA TIỀN NHÓM ---------- */
function initialsOf(name) {
  return name.split(' ').map(w => w[0]).slice(-2).join('').toUpperCase();
}

function renderGroups() {
  const groups = UniDB.getGroups();
  const box = document.getElementById('groupList');
  if (!groups.length) {
    box.innerHTML = '<div class="empty-state"><div class="empty-emoji">👥</div><h4>Chưa có nhóm nào</h4><p>Tạo nhóm để chia tiền với bạn bè — đi chơi, ăn uống, làm đồ án...</p></div>';
    document.getElementById('groupDetailCard').style.display = 'none';
    return;
  }
  box.innerHTML = groups.map(g => {
    const total = g.expenses.reduce((s, e) => s + Number(e.amount), 0);
    const avatars = g.members.slice(0, 4).map(m =>
      '<span class="avatar" title="' + escapeHtml(m) + '">' + initialsOf(m) + '</span>').join('');
    return '<div class="group-card' + (g.id === activeGroupId ? ' active' : '') + '" data-group="' + g.id + '">' +
      '<div class="group-avatars">' + avatars + '</div>' +
      '<div class="group-info"><div class="g-name">' + escapeHtml(g.name) + '</div>' +
      '<div class="g-meta">' + g.members.length + ' thành viên • ' + g.expenses.length + ' khoản chi • Tổng ' + fmtMoney(total) + '</div></div>' +
      '<span class="badge badge-accent">Mở →</span></div>';
  }).join('');
  box.querySelectorAll('[data-group]').forEach(card => card.addEventListener('click', () => {
    activeGroupId = card.dataset.group;
    renderGroups();
    renderGroupDetail();
  }));
  if (activeGroupId) renderGroupDetail();
}

/** Tính số dư ròng của từng thành viên: dương = được nhận, âm = phải trả */
function computeBalances(group) {
  const balances = {};
  group.members.forEach(m => balances[m] = 0);
  group.expenses.forEach(e => {
    balances[e.payer] = (balances[e.payer] || 0) + Number(e.amount);
    Object.entries(e.shares).forEach(([member, share]) => {
      balances[member] = (balances[member] || 0) - Number(share);
    });
  });
  return balances;
}

/** Thuật toán tham lam: đề xuất số lần chuyển tiền ít nhất */
function suggestSettlements(balances) {
  const debtors = Object.entries(balances).filter(([, v]) => v < -0.5).map(([n, v]) => ({ name: n, amount: -v })).sort((a, b) => b.amount - a.amount);
  const creditors = Object.entries(balances).filter(([, v]) => v > 0.5).map(([n, v]) => ({ name: n, amount: v })).sort((a, b) => b.amount - a.amount);
  const suggestions = [];
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amount, creditors[j].amount);
    suggestions.push({ from: debtors[i].name, to: creditors[j].name, amount: Math.round(pay) });
    debtors[i].amount -= pay; creditors[j].amount -= pay;
    if (debtors[i].amount <= 0.5) i++;
    if (creditors[j].amount <= 0.5) j++;
  }
  return suggestions;
}

function renderGroupDetail() {
  const group = UniDB.getGroups().find(g => g.id === activeGroupId);
  const card = document.getElementById('groupDetailCard');
  if (!group) { card.style.display = 'none'; return; }
  card.style.display = 'block';
  document.getElementById('groupDetailName').textContent = group.name;

  // Thành viên
  document.getElementById('groupMembers').innerHTML = group.members.map(m =>
    '<div class="member-row"><span class="avatar">' + initialsOf(m) + '</span>' +
    '<span class="m-name">' + escapeHtml(m) + '</span>' +
    (m !== 'Student A' ? '<button class="mini-btn danger" data-del-member="' + escapeHtml(m) + '" title="Xóa thành viên"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>' : '') +
    '</div>').join('');
  document.querySelectorAll('[data-del-member]').forEach(b => b.addEventListener('click', () => {
    if (!confirm('Xóa thành viên "' + b.dataset.delMember + '" khỏi nhóm?')) return;
    group.members = group.members.filter(m => m !== b.dataset.delMember);
    UniDB.setGroups(UniDB.getGroups());
    toast('Đã xóa thành viên khỏi nhóm.');
  }));

  // Đối soát công nợ
  const balances = computeBalances(group);
  document.getElementById('groupSettlement').innerHTML = group.members.map(m => {
    const bal = Math.round(balances[m] || 0);
    const label = bal > 0 ? '<span class="badge badge-success">Được nhận ' + fmtMoney(bal) + '</span>'
      : bal < 0 ? '<span class="badge badge-danger">Phải trả ' + fmtMoney(-bal) + '</span>'
      : '<span class="badge">Đã cân bằng</span>';
    return '<div class="settle-row"><span class="avatar" style="width:30px;height:30px;font-size:11px">' + initialsOf(m) + '</span><b style="flex:1">' + escapeHtml(m) + '</b>' + label + '</div>';
  }).join('');

  // Gợi ý thanh toán
  const suggestions = suggestSettlements(balances);
  document.getElementById('groupSuggestions').innerHTML = suggestions.length
    ? suggestions.map(s => '<div class="suggest-box">💸 <b>' + escapeHtml(s.from) + '</b> chuyển <b>' + fmtMoney(s.amount) + '</b> cho <b>' + escapeHtml(s.to) + '</b></div>').join('')
    : '<div class="suggest-box">🎉 Mọi người đã cân bằng! Không cần chuyển tiền nữa.</div>';

  // Danh sách khoản chi
  const expBox = document.getElementById('groupExpenses');
  if (!group.expenses.length) {
    expBox.innerHTML = '<div class="empty-state"><div class="empty-emoji">🧾</div><h4>Chưa có khoản chi chung</h4><p>Bấm "Thêm khoản chi chung" để bắt đầu chia tiền.</p></div>';
  } else {
    expBox.innerHTML = group.expenses.slice().sort((a, b) => b.date.localeCompare(a.date)).map(e => {
      const sharesText = Object.entries(e.shares).map(([m, s]) => escapeHtml(m) + ': ' + fmtMoneyShort(s)).join(' • ');
      const modeLabel = e.splitMode === 'equal' ? 'Chia đều' : e.splitMode === 'ratio' ? 'Theo tỷ lệ' : 'Tùy chỉnh';
      return '<div class="ge-item">' +
        '<span class="tx-icon" style="background:var(--accent-soft)">🧾</span>' +
        '<div class="ge-info"><div class="ge-title">' + escapeHtml(e.title) + '</div>' +
        '<div class="ge-meta">' + fmtDateVi(e.date) + ' • ' + escapeHtml(e.payer) + ' thanh toán • ' + modeLabel + '</div>' +
        '<div class="ge-shares">' + sharesText + '</div></div>' +
        '<span class="tx-amount text-expense">' + fmtMoney(e.amount) + '</span>' +
        '<button class="mini-btn danger" data-del-ge="' + e.id + '" title="Xóa"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>' +
        '</div>';
    }).join('');
    expBox.querySelectorAll('[data-del-ge]').forEach(b => b.addEventListener('click', () => {
      if (!confirm('Xóa khoản chi này?')) return;
      group.expenses = group.expenses.filter(e => e.id !== b.dataset.delGe);
      UniDB.setGroups(UniDB.getGroups());
      toast('Đã xóa khoản chi chung.');
    }));
  }
}

function openGroupModal() {
  document.getElementById('groupForm').reset();
  showModal('groupModal');
}

function saveGroup() {
  const name = document.getElementById('groupName').value.trim();
  const members = document.getElementById('groupMembersInput').value
    .split('\n').map(s => s.trim()).filter(Boolean);
  if (!name || members.length < 2) { toast('Vui lòng nhập tên nhóm và ít nhất 2 thành viên!', 'error'); return; }
  const groups = UniDB.getGroups();
  const group = { id: uid(), name: name, members: members, expenses: [] };
  groups.push(group);
  UniDB.setGroups(groups);
  activeGroupId = group.id;
  hideModal('groupModal');
  toast('Yay! Đã tạo nhóm "' + name + '".');
}

function openGroupExpenseModal() {
  const group = UniDB.getGroups().find(g => g.id === activeGroupId);
  if (!group) return;
  document.getElementById('groupExpenseForm').reset();
  document.getElementById('gePayer').innerHTML =
    group.members.map(m => '<option value="' + escapeHtml(m) + '">' + escapeHtml(m) + '</option>').join('');
  document.getElementById('geSplitMode').value = 'equal';
  document.getElementById('geSplitBox').style.display = 'none';
  buildSplitInputs(group);
  showModal('groupExpenseModal');
}

function buildSplitInputs(group) {
  const mode = document.getElementById('geSplitMode').value;
  const box = document.getElementById('geSplitInputs');
  const hint = document.getElementById('geSplitHint');
  if (mode === 'equal') {
    box.innerHTML = '<p class="form-hint">Số tiền sẽ tự động chia đều cho tất cả thành viên.</p>';
    hint.textContent = '';
    return;
  }
  box.innerHTML = group.members.map(m =>
    '<div class="form-row" style="align-items:center;margin-bottom:8px">' +
    '<label style="font-weight:600;font-size:14px">' + escapeHtml(m) + '</label>' +
    '<input class="input" type="number" min="0" data-split-member="' + escapeHtml(m) + '" placeholder="' + (mode === 'ratio' ? 'Tỷ lệ (VD: 2)' : 'Số tiền (₫)') + '">' +
    '</div>').join('');
  hint.textContent = mode === 'ratio'
    ? 'Nhập tỷ lệ phần trăm hoặc số phần cho từng người (VD: 2, 1, 1).'
    : 'Nhập số tiền từng người phải chịu. Tổng phải bằng tổng khoản chi.';
}

function saveGroupExpense() {
  const group = UniDB.getGroups().find(g => g.id === activeGroupId);
  if (!group) return;
  const title = document.getElementById('geTitle').value.trim();
  const amount = Number(document.getElementById('geAmount').value);
  const payer = document.getElementById('gePayer').value;
  const mode = document.getElementById('geSplitMode').value;
  if (!title || !amount || amount <= 0) { toast('Vui lòng nhập tên và số tiền khoản chi!', 'error'); return; }

  let shares = {};
  if (mode === 'equal') {
    const each = Math.round(amount / group.members.length);
    group.members.forEach(m => shares[m] = each);
    // Làm tròn: cộng phần dư vào người đầu tiên
    shares[group.members[0]] += amount - each * group.members.length;
  } else {
    const inputs = document.querySelectorAll('[data-split-member]');
    const values = Array.from(inputs).map(inp => ({ member: inp.dataset.splitMember, value: Number(inp.value) || 0 }));
    const totalValue = values.reduce((s, v) => s + v.value, 0);
    if (totalValue <= 0) { toast('Vui lòng nhập tỷ lệ / số tiền cho từng thành viên!', 'error'); return; }
    if (mode === 'custom' && Math.abs(totalValue - amount) > 1) {
      toast('Tổng số tiền tùy chỉnh (' + fmtMoney(totalValue) + ') phải bằng tổng khoản chi (' + fmtMoney(amount) + ')!', 'error');
      return;
    }
    values.forEach(v => {
      shares[v.member] = mode === 'ratio' ? Math.round(amount * v.value / totalValue) : v.value;
    });
  }

  group.expenses.push({
    id: uid(), title: title, amount: amount, payer: payer,
    splitMode: mode, shares: shares, date: todayStr()
  });
  UniDB.setGroups(UniDB.getGroups());
  hideModal('groupExpenseModal');
  toast('Yay! Đã thêm khoản chi chung.');
}

/* ---------- 7. BÁO CÁO & BIỂU ĐỒ ---------- */
function chartColors() {
  const cs = getComputedStyle(document.documentElement);
  return ['--chart-1', '--chart-2', '--chart-3', '--chart-4', '--chart-5', '--chart-6', '--chart-7', '--chart-8']
    .map(v => cs.getPropertyValue(v).trim());
}
function chartTextColor() {
  return getComputedStyle(document.documentElement).getPropertyValue('--text-faint').trim();
}
function chartGridColor() {
  return getComputedStyle(document.documentElement).getPropertyValue('--border').trim();
}

function makeChart(id, config) {
  const canvas = document.getElementById(id);
  if (!canvas) return;
  if (charts[id]) { charts[id].destroy(); delete charts[id]; }
  if (window.Chart) {
    charts[id] = new Chart(canvas, config);
  } else {
    // Fallback CSS khi không tải được Chart.js
    canvas.style.display = 'none';
    const wrap = canvas.parentElement;
    let fb = wrap.querySelector('.css-chart-fallback');
    if (!fb) {
      fb = document.createElement('div');
      fb.className = 'css-chart-fallback';
      wrap.appendChild(fb);
    }
    fb.innerHTML = '<p class="text-soft" style="font-size:13px;padding:12px;">(Không tải được thư viện biểu đồ — cần kết nối mạng để xem biểu đồ. Số liệu vẫn đầy đủ trong các mục khác.)</p>';
  }
}

function renderReports() {
  const month = monthStrOf(todayStr());
  const txs = UniDB.getTransactions();

  /* --- Biểu đồ tròn: chi tiêu theo danh mục (tháng này) --- */
  const byCat = {};
  txs.filter(t => t.type === 'expense' && monthStrOf(t.date) === month)
    .forEach(t => { byCat[t.categoryId] = (byCat[t.categoryId] || 0) + Number(t.amount); });
  const catEntries = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  const colors = chartColors();
  makeChart('chartCategory', {
    type: 'doughnut',
    data: {
      labels: catEntries.map(([id]) => findCategory(id).name),
      datasets: [{ data: catEntries.map(([, v]) => v), backgroundColor: colors, borderWidth: 2, borderColor: getComputedStyle(document.documentElement).getPropertyValue('--card').trim() }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom', labels: { color: chartTextColor(), boxWidth: 12, font: { size: 11 } } } }
    }
  });

  // Xếp hạng danh mục
  const totalExp = catEntries.reduce((s, [, v]) => s + v, 0) || 1;
  document.getElementById('catRanking').innerHTML = catEntries.length
    ? catEntries.map(([id, v], i) =>
        '<div class="cat-rank-row"><span class="rank-dot" style="background:' + colors[i % colors.length] + '"></span>' +
        '<span class="rank-name">' + findCategory(id).icon + ' ' + findCategory(id).name + '</span>' +
        '<span class="rank-val">' + fmtMoney(v) + '</span>' +
        '<span class="rank-pct">' + Math.round(v / totalExp * 100) + '%</span></div>').join('')
    : '<p class="text-soft" style="font-size:13.5px;padding:10px 0;">Chưa có chi tiêu tháng này.</p>';

  /* --- Biểu đồ cột: thu & chi 6 tháng gần nhất --- */
  const labels = [], incData = [], expData = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(); d.setMonth(d.getMonth() - i);
    const m = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    labels.push('T' + (d.getMonth() + 1) + '/' + String(d.getFullYear()).slice(2));
    const mTx = txs.filter(t => monthStrOf(t.date) === m);
    incData.push(mTx.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0));
    expData.push(mTx.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0));
  }
  const cs = getComputedStyle(document.documentElement);
  makeChart('chartMonthly', {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        { label: 'Thu', data: incData, backgroundColor: cs.getPropertyValue('--success').trim(), borderRadius: 6 },
        { label: 'Chi', data: expData, backgroundColor: cs.getPropertyValue('--danger').trim(), borderRadius: 6 }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { labels: { color: chartTextColor(), boxWidth: 12, font: { size: 11 } } } },
      scales: {
        x: { ticks: { color: chartTextColor(), font: { size: 11 } }, grid: { display: false } },
        y: { ticks: { color: chartTextColor(), font: { size: 10 }, callback: v => fmtMoneyShort(v) }, grid: { color: chartGridColor() } }
      }
    }
  });

  /* --- Biểu đồ đường: dòng tiền theo thời gian --- */
  const days = Number(document.getElementById('reportRange').value || 30);
  const tLabels = [], tInc = [], tExp = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = addDaysStr(todayStr(), -i);
    tLabels.push(fmtDateVi(d).slice(0, 5));
    const dayTx = txs.filter(t => t.date === d);
    tInc.push(dayTx.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0));
    tExp.push(dayTx.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0));
  }
  makeChart('chartTrend', {
    type: 'line',
    data: {
      labels: tLabels,
      datasets: [
        { label: 'Thu', data: tInc, borderColor: cs.getPropertyValue('--success').trim(), backgroundColor: cs.getPropertyValue('--success').trim() + '22', fill: true, tension: .35, pointRadius: 0, borderWidth: 2.5 },
        { label: 'Chi', data: tExp, borderColor: cs.getPropertyValue('--danger').trim(), backgroundColor: cs.getPropertyValue('--danger').trim() + '22', fill: true, tension: .35, pointRadius: 0, borderWidth: 2.5 }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { labels: { color: chartTextColor(), boxWidth: 12, font: { size: 11 } } } },
      scales: {
        x: { ticks: { color: chartTextColor(), font: { size: 9 }, maxTicksLimit: 10 }, grid: { display: false } },
        y: { ticks: { color: chartTextColor(), font: { size: 10 }, callback: v => fmtMoneyShort(v) }, grid: { color: chartGridColor() } }
      }
    }
  });
}

/* ---------- 8. IMPORT / EXPORT EXCEL ---------- */
function handleExport() {
  if (!window.ExcelIO) { toast('Không tải được module Excel.', 'error'); return; }
  ExcelIO.exportTransactions(UniDB.getTransactions(), UniDB.getCategories());
}

function handleImportFile(file) {
  if (!window.ExcelIO) { toast('Không tải được module Excel.', 'error'); return; }
  ExcelIO.importTransactions(file).then(result => {
    pendingImport = result;
    showImportPreview(result);
  }).catch(err => toast('Lỗi đọc file: ' + err.message, 'error'));
}

function showImportPreview(result) {
  const { rows, errors } = result;
  const validCount = rows.filter(r => r.valid).length;
  const dupCount = rows.filter(r => r.duplicate).length;
  document.getElementById('importSummary').innerHTML =
    '<p style="font-size:14px;">Tìm thấy <b>' + rows.length + '</b> dòng dữ liệu — ' +
    '<b class="text-income">' + validCount + ' hợp lệ</b>' +
    (dupCount ? ', <b style="color:var(--warning)">' + dupCount + ' trùng lặp</b>' : '') +
    (errors.length ? ', <b class="text-expense">' + errors.length + ' lỗi</b>' : '') + '.</p>' +
    (errors.length ? '<p class="form-hint" style="color:var(--danger)">' + errors.slice(0, 3).join('<br>') + '</p>' : '');

  const table = document.getElementById('importTable');
  table.innerHTML = '<thead><tr><th>Tên</th><th>Số tiền</th><th>Loại</th><th>Ngày</th><th>Danh mục</th><th>Trạng thái</th></tr></thead><tbody>' +
    rows.slice(0, 50).map(r => {
      const cls = !r.valid ? 'row-error' : r.duplicate ? 'row-dup' : '';
      const status = !r.valid ? '❌ ' + escapeHtml(r.error || 'Lỗi') : r.duplicate ? '⚠️ Trùng lặp' : '✅ Hợp lệ';
      return '<tr class="' + cls + '"><td>' + escapeHtml(r.name || '') + '</td><td>' + fmtMoney(r.amount || 0) + '</td>' +
        '<td>' + (r.type === 'income' ? 'Thu' : 'Chi') + '</td><td>' + fmtDateVi(r.date || '') + '</td>' +
        '<td>' + escapeHtml(r.categoryName || '') + '</td><td>' + status + '</td></tr>';
    }).join('') + '</tbody>';
  showModal('importModal');
}

function confirmImport() {
  if (!pendingImport) return;
  const toImport = pendingImport.rows.filter(r => r.valid && !r.duplicate);
  if (!toImport.length) { toast('Không có dòng hợp lệ nào để import!', 'error'); return; }
  const txs = UniDB.getTransactions();
  toImport.forEach(r => txs.push({
    id: uid(), name: r.name, amount: r.amount, type: r.type, date: r.date,
    categoryId: r.categoryId, wallet: r.wallet || UniDB.getDefaultWallet(), note: r.note || '', tags: r.tags || []
  }));
  UniDB.setTransactions(txs);
  pendingImport = null;
  hideModal('importModal');
  toast('Yay! Đã import ' + toImport.length + ' giao dịch thành công.');
}

/* ---------- 9. TABS & KHỞI TẠO ---------- */
function switchTab(tabName) {
  document.querySelectorAll('#expenseTabs .tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'panel-' + tabName));
  if (tabName === 'reports') renderReports();
}

function renderAll() {
  renderWallets();
  renderOverview();
  renderTransactions();
  renderBudgets();
  renderCategories();
  renderGroups();
  // Cập nhật bộ lọc danh mục
  const catFilter = document.getElementById('txCatFilter');
  const current = catFilter.value;
  catFilter.innerHTML = '<option value="all">Tất cả danh mục</option>' +
    UniDB.getCategories().map(c => '<option value="' + c.id + '">' + c.icon + ' ' + escapeHtml(c.name) + '</option>').join('');
  catFilter.value = current;
  if (document.querySelector('#panel-reports.active')) renderReports();
}

document.addEventListener('DOMContentLoaded', function () {
  document.getElementById('budgetMonth').value = monthStrOf(todayStr());
  renderAll();

  window.addEventListener('unispace:change', renderAll);
  window.addEventListener('unispace:themechange', () => {
    if (document.querySelector('#panel-reports.active')) renderReports();
  });

  // Tabs
  document.querySelectorAll('#expenseTabs .tab-btn').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));
  // Mở tab Group Expense khi vào từ Dashboard (#group)
  if (window.location.hash === '#group') switchTab('groups');
  document.getElementById('walletForm').addEventListener('submit', e => {
    e.preventDefault();
    addWallet();
  });
  document.getElementById('walletList').addEventListener('click', e => {
    const button = e.target.closest('[data-wallet-default]');
    if (!button) return;
    UniDB.setDefaultWallet(button.dataset.walletDefault);
    toast('Đã cập nhật ví mặc định.');
  });

  // Giao dịch
  document.getElementById('addTxBtn').addEventListener('click', () => openTxModal());
  document.getElementById('txTypeExpense').addEventListener('click', () => setTxFormType('expense'));
  document.getElementById('txTypeIncome').addEventListener('click', () => setTxFormType('income'));
  document.getElementById('txSaveBtn').addEventListener('click', saveTx);
  document.getElementById('txForm').addEventListener('submit', e => { e.preventDefault(); saveTx(); });
  ['txSearch', 'txTypeFilter', 'txCatFilter', 'txTimeFilter'].forEach(id =>
    document.getElementById(id).addEventListener('input', renderTransactions));

  // Ngân sách
  document.getElementById('budgetMonth').addEventListener('change', renderBudgets);
  document.getElementById('addBudgetBtn').addEventListener('click', () => openBudgetModal());
  document.getElementById('budgetSaveBtn').addEventListener('click', saveBudget);
  document.getElementById('budgetForm').addEventListener('submit', e => { e.preventDefault(); saveBudget(); });

  // Danh mục
  document.querySelectorAll('.cat-type-toggle .tab-btn').forEach(b => b.addEventListener('click', () => {
    catViewType = b.dataset.cattype;
    document.querySelectorAll('.cat-type-toggle .tab-btn').forEach(x => x.classList.toggle('active', x === b));
    renderCategories();
  }));
  document.getElementById('addCatBtn').addEventListener('click', () => openCatModal());
  document.getElementById('catSaveBtn').addEventListener('click', saveCategory);
  document.getElementById('catForm').addEventListener('submit', e => { e.preventDefault(); saveCategory(); });

  // Group Expense
  document.getElementById('addGroupBtn').addEventListener('click', openGroupModal);
  document.getElementById('groupSaveBtn').addEventListener('click', saveGroup);
  document.getElementById('groupForm').addEventListener('submit', e => { e.preventDefault(); saveGroup(); });
  document.getElementById('addGroupExpenseBtn').addEventListener('click', openGroupExpenseModal);
  document.getElementById('geSplitMode').addEventListener('change', () => {
    const group = UniDB.getGroups().find(g => g.id === activeGroupId);
    if (group) buildSplitInputs(group);
  });
  document.getElementById('geSaveBtn').addEventListener('click', saveGroupExpense);
  document.getElementById('groupExpenseForm').addEventListener('submit', e => { e.preventDefault(); saveGroupExpense(); });
  document.getElementById('addMemberForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('newMemberName').value.trim();
    if (!name) return;
    const group = UniDB.getGroups().find(g => g.id === activeGroupId);
    if (!group) return;
    if (group.members.includes(name)) { toast('Thành viên đã tồn tại trong nhóm!', 'error'); return; }
    group.members.push(name);
    UniDB.setGroups(UniDB.getGroups());
    document.getElementById('newMemberName').value = '';
    toast('Đã thêm ' + name + ' vào nhóm.');
  });
  document.getElementById('deleteGroupBtn').addEventListener('click', () => {
    if (!confirm('Xóa nhóm này và toàn bộ khoản chi?')) return;
    UniDB.setGroups(UniDB.getGroups().filter(g => g.id !== activeGroupId));
    activeGroupId = null;
    toast('Đã xóa nhóm.');
  });

  // Báo cáo
  document.getElementById('reportRange').addEventListener('change', renderReports);

  // Excel
  document.getElementById('exportBtn').addEventListener('click', handleExport);
  document.getElementById('importBtn').addEventListener('click', () => document.getElementById('importFile').click());
  document.getElementById('importFile').addEventListener('change', e => {
    if (e.target.files[0]) handleImportFile(e.target.files[0]);
    e.target.value = '';
  });
  document.getElementById('importConfirmBtn').addEventListener('click', confirmImport);
});
