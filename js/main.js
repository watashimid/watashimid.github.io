'use strict';

/* ---------- 1. CÂU ĐỘNG VIÊN THEO THỜI GIAN TRONG NGÀY ---------- */
const USER_NAME_KEY = 'unispace_user_name';
const COMMUNITY_QUOTES_KEY = 'unispace_community_quotes';
let communityQuotes = [];

const QUOTES = {
  morning:   ['Buổi sáng tràn đầy năng lượng — hôm nay bạn định chinh phục những gì?', 'Một ngày mới, một cơ hội mới. Cố lên nhé!', 'Bắt đầu ngày mới bằng một ly cà phê và một kế hoạch thật đẹp.'],
  afternoon: ['Buổi chiều là lúc nước rút — một chút kỷ luật, một chút chill!', 'Đừng quên nghỉ giải lao giữa các buổi học nhé.', 'Chiều nay học gì? Kiểm tra lịch trình của bạn nào.'],
  evening:   ['Buổi tối yên tĩnh — thời gian tuyệt vời để ôn bài và tổng kết ngày.', 'Hôm nay bạn đã làm rất tốt rồi. Nghỉ ngơi một chút nhé!', 'Tối nay ôn nhẹ nhàng thôi, đừng thức khuya quá nha.'],
  night:     ['Khuya rồi đó — ngủ sớm để mai dậy sớm học bài nhé!', 'Deadline đang đến gần, cố lên nhé! Nhưng đừng quên sức khỏe.']
};

const QUOTES_EN = {
  morning:   ['A fresh morning is full of possibilities. What will you accomplish today?', 'A new day, a new opportunity. You’ve got this!', 'Start the day with a coffee and a thoughtful plan.'],
  afternoon: ['The afternoon is a great time to make steady progress.', 'Remember to take a break between classes.', 'What are you studying this afternoon? Check your schedule.'],
  evening:   ['A quiet evening is a lovely time to review and reflect.', 'You did great today. Take some time to rest!', 'Take it easy tonight, and try not to stay up too late.'],
  night:     ['It’s late—get some sleep so you can start fresh tomorrow.', 'Deadlines are coming up. Keep going, and take care of yourself.']
};

function getGreeting(name, language) {
  const h = new Date().getHours();
  const period = h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 18 ? 'afternoon' : h >= 18 && h < 22 ? 'evening' : 'night';
  const greetings = language === 'en'
    ? { morning: 'Good morning', afternoon: 'Good afternoon', evening: 'Good evening', night: 'Good night' }
    : { morning: 'Chào buổi sáng', afternoon: 'Chào buổi chiều', evening: 'Chào buổi tối', night: 'Chúc ngủ ngon' };
  const emoji = { morning: '☀️', afternoon: '🌤️', evening: '🌆', night: '🌙' };
  return { text: greetings[period] + ', ' + name + '! ' + emoji[period], key: period };
}

/* ---------- 2. RENDER WELCOME ---------- */
function renderWelcome() {
  const language = localStorage.getItem('unispace_language') === 'en' ? 'en' : 'vi';
  const name = localStorage.getItem(USER_NAME_KEY) || 'Student A';
  const g = getGreeting(name, language);
  document.getElementById('welcomeGreeting').textContent = g.text;
  const now = new Date();
  const dateText = language === 'en'
    ? now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: '2-digit', year: 'numeric' })
    : weekdayVi(todayStr()) + ' • ' + now.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const timeText = now.toLocaleTimeString(language === 'en' ? 'en-US' : 'vi-VN', {
    hour: '2-digit', minute: '2-digit', hour12: language === 'en'
  });
  document.getElementById('welcomeDate').textContent = dateText + ' • ' + timeText;
  const quotes = (language === 'en' ? QUOTES_EN : QUOTES)[g.key];
  const submittedQuotes = communityQuotes.filter(quote => quote.language === language);
  const selectedQuote = submittedQuotes.length
    ? submittedQuotes[submittedQuotes.length - 1].text
    : quotes[now.getDate() % quotes.length];
  document.getElementById('welcomeQuote').textContent = selectedQuote;

  const today = todayStr();
  const todayEvents = UniDB.getEvents().filter(e => e.date === today);
  const openTasks = UniDB.getTasks().filter(t => !t.done);
  document.getElementById('chipClasses').textContent = todayEvents.length;
  document.getElementById('chipTasks').textContent = openTasks.length;
  document.getElementById('chipClassesLabel').textContent = language === 'en'
    ? (todayEvents.length === 1 ? 'class today' : 'classes today')
    : 'buổi học hôm nay';
  document.getElementById('chipTasksLabel').textContent = language === 'en'
    ? (openTasks.length === 1 ? 'task to do' : 'tasks to do')
    : 'việc cần làm';
  document.getElementById('chipBalance').textContent = fmtMoney(getBalance());
}

function initCommunityQuotes() {
  try {
    const storedQuotes = localStorage.getItem(COMMUNITY_QUOTES_KEY);
    communityQuotes = storedQuotes ? JSON.parse(storedQuotes) : [];
    if (!Array.isArray(communityQuotes) || communityQuotes.some(quote =>
      !quote || typeof quote.text !== 'string' || (quote.language !== 'vi' && quote.language !== 'en')
    )) {
      throw new Error('Invalid saved community quote data.');
    }
  } catch (error) {
    console.error('Unable to load saved community quotes.', error);
    communityQuotes = [];
    toast(document.documentElement.lang === 'en'
      ? 'Saved quotes could not be loaded from this browser.'
      : 'Không thể tải câu nói đã lưu trong trình duyệt.', 'error');
  }

  const openButton = document.getElementById('openQuoteModal');
  const quoteInput = document.getElementById('quoteInput');
  const quoteError = document.getElementById('quoteError');
  const quoteForm = document.getElementById('quoteForm');
  openButton.addEventListener('click', () => {
    quoteForm.reset();
    quoteError.hidden = true;
    quoteError.textContent = '';
    showModal('quoteModal');
    quoteInput.focus();
  });
  quoteForm.addEventListener('submit', event => {
    event.preventDefault();
    const text = quoteInput.value.trim();
    if (!text) {
      quoteError.textContent = document.documentElement.lang === 'en'
        ? 'Please enter a quote before submitting.'
        : 'Vui lòng nhập câu nói trước khi gửi.';
      quoteError.hidden = false;
      return;
    }

    const quote = { text: text, language: localStorage.getItem('unispace_language') === 'en' ? 'en' : 'vi' };
    const nextQuotes = communityQuotes.concat(quote);
    try {
      localStorage.setItem(COMMUNITY_QUOTES_KEY, JSON.stringify(nextQuotes));
    } catch (error) {
      console.error('Unable to save community quote.', error);
      quoteError.textContent = document.documentElement.lang === 'en'
        ? 'Could not save your quote in this browser. Check the browser storage settings and try again.'
        : 'Không thể lưu câu nói trong trình duyệt. Hãy kiểm tra bộ nhớ trình duyệt rồi thử lại.';
      quoteError.hidden = false;
      return;
    }

    communityQuotes = nextQuotes;
    hideModal('quoteModal');
    renderWelcome();
    toast(document.documentElement.lang === 'en' ? 'Your quote was added!' : 'Đã thêm câu nói của bạn!');
  });
}

function updateAccountDisplay(name) {
  const accountName = document.getElementById('accountName');
  const avatar = document.getElementById('avatarBtn');
  const normalizedName = name.trim() || 'Student A';
  const initials = normalizedName.split(/\s+/).slice(-2).map(part => part.charAt(0)).join('').toUpperCase();
  if (accountName) accountName.textContent = normalizedName;
  if (avatar) {
    avatar.textContent = initials || 'U';
    avatar.title = (document.documentElement.lang === 'en' ? 'Account: ' : 'Tài khoản: ') + normalizedName;
  }
}

function openLogin() {
  const overlay = document.getElementById('loginOverlay');
  const nameInput = document.getElementById('loginName');
  const error = document.getElementById('loginError');
  nameInput.value = localStorage.getItem(USER_NAME_KEY) || '';
  error.hidden = true;
  error.textContent = '';
  overlay.classList.add('open');
  nameInput.focus();
}

function initDemoLogin() {
  const savedName = localStorage.getItem(USER_NAME_KEY);
  updateAccountDisplay(savedName || 'Student A');

  const loginForm = document.getElementById('loginForm');
  loginForm.addEventListener('submit', event => {
    event.preventDefault();
    const name = document.getElementById('loginName').value.trim();
    const password = document.getElementById('loginPassword').value;
    const error = document.getElementById('loginError');
    if (!name || !password.trim()) {
      error.textContent = document.documentElement.lang === 'en'
        ? 'Enter your name and password to continue.'
        : 'Vui lòng nhập tên và mật khẩu để tiếp tục.';
      error.hidden = false;
      return;
    }

    try {
      localStorage.setItem(USER_NAME_KEY, name);
    } catch (storageError) {
      error.textContent = document.documentElement.lang === 'en'
        ? 'Could not save your name in this browser. Please check your browser storage settings.'
        : 'Không thể lưu tên trong trình duyệt. Vui lòng kiểm tra cài đặt lưu trữ.';
      error.hidden = false;
      return;
    }

    updateAccountDisplay(name);
    document.getElementById('loginPassword').value = '';
    document.getElementById('loginOverlay').classList.remove('open');
    renderWelcome();
  });

  const loginButton = document.querySelector('#avatarMenu [data-action="login"]');
  if (loginButton) loginButton.addEventListener('click', openLogin);
  if (!savedName) openLogin();
}

/* ---------- 3. RENDER FINANCIAL OVERVIEW ---------- */
let finChart = null;

function renderFinancial() {
  const month = monthStrOf(todayStr());
  const stats = getMonthStats(month);
  const budget = getBudgetOverview(month);

  document.getElementById('finBalance').textContent = fmtMoney(getBalance());
  document.getElementById('finIncome').textContent = fmtMoney(stats.income);
  document.getElementById('finExpense').textContent = fmtMoney(stats.expense);
  document.getElementById('finBudget').textContent = fmtMoney(budget.remaining);

  // Thanh tiến trình ngân sách tháng này
  const budgetPct = budget.totalLimit ? Math.min(100, Math.round(budget.spent / budget.totalLimit * 100)) : 0;
  const budgetBar = document.getElementById('budgetProgressBar');
  budgetBar.style.width = budgetPct + '%';
  budgetBar.className = 'progress-bar' + (budgetPct >= 100 ? ' danger' : budgetPct >= 80 ? '' : ' success');
  document.getElementById('budgetProgressText').textContent = budget.totalLimit
    ? ('Đã dùng ' + fmtMoneyShort(budget.spent) + ' / ' + fmtMoneyShort(budget.totalLimit) + ' • ' + budgetPct + '%')
    : 'Chưa đặt ngân sách';

  // Danh mục chi tiêu nhiều nhất tháng này
  const byCat = {};
  UniDB.getTransactions().filter(t => t.type === 'expense' && monthStrOf(t.date) === month)
    .forEach(t => { byCat[t.categoryId] = (byCat[t.categoryId] || 0) + Number(t.amount); });
  const topEntry = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];
  document.getElementById('topCatLine').innerHTML = topEntry
    ? ('Chi tiêu nhiều nhất: <b>' + findCategory(topEntry[0]).icon + ' <span data-i18n>' + escapeHtml(findCategory(topEntry[0]).name) + '</span></b> — ' + fmtMoney(topEntry[1]))
    : 'Tháng này bạn chưa chi tiêu cho danh mục nào.';

  // Giao dịch gần đây (5 giao dịch mới nhất)
  const recent = UniDB.getTransactions()
    .slice().sort((a, b) => (b.date + (b.time || '')).localeCompare(a.date + (a.time || '')))
    .slice(0, 5);
  const list = document.getElementById('recentTxList');
  if (!recent.length) {
    list.innerHTML = '<div class="empty-state"><div class="empty-emoji">💸</div><h4>Chưa có giao dịch nào</h4><p>Hãy thêm giao dịch đầu tiên của bạn!</p></div>';
  } else {
    list.innerHTML = recent.map(t => {
      const cat = findCategory(t.categoryId);
      const sign = t.type === 'income' ? '+' : '−';
      const cls = t.type === 'income' ? 'text-income' : 'text-expense';
      return '<div class="tx-item">' +
        '<span class="tx-icon" style="background:' + cat.color + '22">' + cat.icon + '</span>' +
        '<div class="tx-info"><div class="tx-name">' + escapeHtml(t.name) + '</div>' +
        '<div class="tx-meta"><span data-i18n>' + escapeHtml(cat.name) + '</span> • ' + fmtDateVi(t.date) + '</div></div>' +
        '<span class="tx-amount ' + cls + '">' + sign + fmtMoney(t.amount) + '</span></div>';
    }).join('');
  }

  drawFinanceChart();
}

/** Vẽ biểu đồ thu/chi 7 ngày gần nhất (Chart.js, có fallback CSS) */
function drawFinanceChart() {
  const canvas = document.getElementById('finChart');
  if (!canvas) return;
  const labels = [], incomeData = [], expenseData = [];
  for (let i = 6; i >= 0; i--) {
    const d = addDaysStr(todayStr(), -i);
    labels.push(fmtDateVi(d).slice(0, 5));
    const dayTx = UniDB.getTransactions().filter(t => t.date === d);
    incomeData.push(dayTx.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0));
    expenseData.push(dayTx.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0));
  }

  if (window.Chart) {
    if (finChart) finChart.destroy();
    const cs = getComputedStyle(document.documentElement);
    finChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          { label: 'Thu', data: incomeData, backgroundColor: cs.getPropertyValue('--success').trim(), borderRadius: 6, barPercentage: .55 },
          { label: 'Chi', data: expenseData, backgroundColor: cs.getPropertyValue('--danger').trim(), borderRadius: 6, barPercentage: .55 }
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { labels: { color: cs.getPropertyValue('--text-soft').trim(), boxWidth: 12, font: { size: 11 } } } },
        scales: {
          x: { ticks: { color: cs.getPropertyValue('--text-faint').trim(), font: { size: 10 } }, grid: { display: false } },
          y: { ticks: { color: cs.getPropertyValue('--text-faint').trim(), font: { size: 10 }, callback: v => fmtMoneyShort(v) }, grid: { color: cs.getPropertyValue('--border').trim() } }
        }
      }
    });
  } else {
    // Fallback: vẽ cột bằng CSS khi không tải được Chart.js (mất mạng)
    const max = Math.max(...incomeData, ...expenseData, 1);
    canvas.outerHTML = '<div class="css-chart">' + labels.map((l, i) =>
      '<div class="css-col"><div class="css-bars">' +
      '<span class="css-bar" style="height:' + Math.max(3, incomeData[i] / max * 100) + '%;background:var(--success)"></span>' +
      '<span class="css-bar" style="height:' + Math.max(3, expenseData[i] / max * 100) + '%;background:var(--danger)"></span>' +
      '</div><small>' + l + '</small></div>').join('') + '</div>';
  }
}

/* ---------- 4. RENDER STUDY OVERVIEW ---------- */
function renderStudy() {
  const today = todayStr();
  const nowTime = new Date().toTimeString().slice(0, 5);

  // Môn học tiếp theo (sự kiện hôm nay chưa bắt đầu / đang diễn ra)
  const todayEvents = UniDB.getEvents()
    .filter(e => e.date === today && !e.allDay)
    .sort((a, b) => a.start.localeCompare(b.start));
  const next = todayEvents.find(e => e.end >= nowTime) || todayEvents[todayEvents.length - 1];
  const nextBox = document.getElementById('nextClassBox');
  if (next) {
    nextBox.innerHTML = '<div class="next-class">' +
      '<span class="nc-time">' + next.start + ' – ' + next.end + '</span>' +
      '<div><div class="nc-name">' + escapeHtml(next.title) + '</div>' +
      '<div class="nc-loc">📍 ' + escapeHtml(next.location || 'Chưa có địa điểm') + '</div></div></div>';
  } else {
    nextBox.innerHTML = '<div class="empty-state" style="padding:14px"><div class="empty-emoji">🎉</div><h4>Hôm nay không có lịch học</h4><p>Tận hưởng ngày nghỉ hoặc ôn bài nhẹ nhàng nhé!</p></div>';
  }

  // Lịch học hôm nay: hiển thị lịch đầy đủ hơn ngay trên Dashboard
  const todayClasses = UniDB.getEvents()
    .filter(e => e.date === today)
    .sort((a, b) => (a.allDay ? '00:00' : a.start).localeCompare(b.allDay ? '00:00' : b.start));
  const tcList = document.getElementById('todayClassesList');
  if (!todayClasses.length) {
    tcList.innerHTML = '<p class="text-soft" style="font-size:13.5px;padding:6px 0;">Hôm nay không có lịch học. Nghỉ ngơi hoặc ôn bài nhẹ nhàng nhé!</p>';
  } else {
    tcList.innerHTML = todayClasses.slice(0, 4).map(e =>
      '<div class="today-class-item"><span class="tc-dot" style="background:' + (e.color || 'var(--primary)') + '"></span>' +
      '<span class="tc-time">' + (e.allDay ? 'Cả ngày' : e.start + ' – ' + e.end) + '</span>' +
      '<span class="tc-name">' + escapeHtml(e.title) + '</span>' +
      (e.location ? '<span class="tc-loc">📍 ' + escapeHtml(e.location) + '</span>' : '') + '</div>'
    ).join('');
  }

  // Việc chưa hoàn thành — có thể đánh dấu hoàn tất ngay trên Dashboard
  const openTasks = UniDB.getTasks().filter(t => !t.done)
    .sort((a, b) => (a.deadline || '').localeCompare(b.deadline || '')).slice(0, 4);
  const todoList = document.getElementById('todoList');
  if (!openTasks.length) {
    todoList.innerHTML = '<p class="text-soft" style="font-size:13.5px;padding:6px 0;">Không còn việc nào. Tuyệt vời! 🎉</p>';
  } else {
    todoList.innerHTML = openTasks.map(t => {
      const due = t.deadline || today;
      const daysLeft = Math.round((parseDateStr(due) - parseDateStr(today)) / 86400000);
      const badge = daysLeft < 0 ? '<span class="badge badge-danger">Quá hạn</span>'
        : daysLeft === 0 ? '<span class="badge badge-warning">Hôm nay</span>'
        : daysLeft <= 3 ? '<span class="badge badge-warning">Còn ' + daysLeft + ' ngày</span>'
        : '<span class="badge badge-info">' + fmtDateVi(due) + '</span>';
      return '<div class="todo-item"><button class="todo-check" data-todo-toggle="' + t.id + '" title="Đánh dấu hoàn thành"></button>' +
        '<div class="todo-info"><div class="todo-title">' + escapeHtml(t.title) + '</div>' +
        '<div class="todo-meta">' + (t.subject ? '📚 ' + escapeHtml(t.subject) + ' • ' : '') + fmtDateVi(due) + '</div></div>' + badge + '</div>';
    }).join('');
    todoList.querySelectorAll('[data-todo-toggle]').forEach(btn => btn.addEventListener('click', () => {
      const tasks = UniDB.getTasks();
      const task = tasks.find(x => x.id === btn.dataset.todoToggle);
      if (task) { task.done = true; UniDB.setTasks(tasks); toast('Đã hoàn thành nhiệm vụ! 🎉'); }
    }));
  }

  // Tiến độ học tập = tỷ lệ công việc đã hoàn thành
  const tasks = UniDB.getTasks();
  const done = tasks.filter(t => t.done).length;
  const pct = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  document.getElementById('studyProgressBar').style.width = pct + '%';
  document.getElementById('studyProgressText').textContent = pct + '%';
  document.getElementById('studyProgressSub').textContent =
    tasks.length ? ('Đã hoàn thành ' + done + '/' + tasks.length + ' công việc') : 'Chưa có công việc nào — hãy thêm việc đầu tiên!';
}

/* ---------- 5. RENDER TIMELINE HÔM NAY ---------- */
function renderTodayTimeline() {
  const today = todayStr();
  const events = UniDB.getEvents()
    .filter(e => e.date === today)
    .sort((a, b) => (a.allDay ? '00:00' : a.start).localeCompare(b.allDay ? '00:00' : b.start));
  document.getElementById('todayCount').textContent = events.length + ' sự kiện';
  const box = document.getElementById('todayTimeline');
  if (!events.length) {
    box.innerHTML = '<div class="empty-state"><div class="empty-emoji">🌤️</div><h4>Ngày hôm nay trống trải</h4><p>Thêm lịch trình mới để ngày thêm ý nghĩa!</p></div>';
    return;
  }
  box.innerHTML = events.map(e =>
    '<div class="tl-item"><div class="tl-time">' + (e.allDay ? 'Cả ngày' : e.start + ' – ' + e.end) + '</div>' +
    '<div class="tl-title">' + escapeHtml(e.title) + '</div>' +
    (e.location ? '<div class="tl-loc">📍 ' + escapeHtml(e.location) + '</div>' : '') + '</div>'
  ).join('');
}

/* ---------- 6. RENDER UPCOMING EVENTS ---------- */
function renderUpcoming() {
  const today = todayStr();
  const upcoming = UniDB.getEvents()
    .filter(e => e.date >= today)
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
    .slice(0, 4);
  const box = document.getElementById('upcomingList');
  if (!upcoming.length) {
    box.innerHTML = '<div class="empty-state"><div class="empty-emoji">🗓️</div><h4>Chưa có sự kiện sắp tới</h4><p>Tạo lịch trình mới trong Smart Schedule nhé!</p></div>';
    return;
  }
  const monthNames = ['Thg 1', 'Thg 2', 'Thg 3', 'Thg 4', 'Thg 5', 'Thg 6', 'Thg 7', 'Thg 8', 'Thg 9', 'Thg 10', 'Thg 11', 'Thg 12'];
  box.innerHTML = upcoming.map(e => {
    const d = parseDateStr(e.date);
    const rel = e.date === today ? 'Hôm nay' : (addDaysStr(today, 1) === e.date ? 'Ngày mai' : weekdayVi(e.date));
    return '<div class="upcoming-item">' +
      '<div class="upcoming-date"><b>' + d.getDate() + '</b><span>' + monthNames[d.getMonth()] + '</span></div>' +
      '<div class="upcoming-info"><div class="up-name">' + escapeHtml(e.title) + '</div>' +
      '<div class="up-meta">' + rel + ' • ' + (e.allDay ? 'Cả ngày' : e.start + ' – ' + e.end) + (e.location ? ' • 📍 ' + escapeHtml(e.location) : '') + '</div></div></div>';
  }).join('');
}

/* ---------- 7. RENDER PRODUCTIVITY ---------- */
function renderProductivity() {
  const tasks = UniDB.getTasks();
  const done = tasks.filter(t => t.done).length;
  const left = tasks.length - done;
  const pct = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  document.getElementById('prodDone').textContent = done;
  document.getElementById('prodLeft').textContent = left;
  document.getElementById('prodPercent').textContent = pct + '%';
  const ring = document.getElementById('prodRing');
  const circumference = 314; // 2πr với r = 50
  ring.style.strokeDashoffset = circumference - circumference * pct / 100;
  const quotes = [
    'Một chút kỷ luật, một chút chill!',
    pct === 100 ? 'Yay! Bạn đã hoàn thành tất cả nhiệm vụ. Xuất sắc!' : 'Cố lên, từng bước nhỏ mỗi ngày!',
    'Deadline đang đến gần, cố lên nhé!',
    'Đừng quên nghỉ ngơi để nạp lại năng lượng.'
  ];
  document.getElementById('prodQuote').textContent = quotes[Math.min(quotes.length - 1, Math.floor(pct / 34))];

  const doneBox = document.getElementById('recentDoneList');
  const doneTasks = tasks.filter(t => t.done).slice(-3).reverse();
  doneBox.innerHTML = doneTasks.length ? doneTasks.map(t =>
    '<div class="done-item"><span class="done-check">✓</span><span class="done-title">' +
    escapeHtml(t.title) + '</span><span class="done-date">' + fmtDateVi(t.deadline || todayStr()) + '</span></div>'
  ).join('') : '<p class="text-soft" style="font-size:13px;padding:6px 0;">Chưa có việc nào hoàn thành gần đây.</p>';
}

/* ---------- 8. NOTE MANAGER ---------- */
const NOTE_COLORS = ['#FFF3D9', '#FFE9F1', '#EFEAFF', '#DFF7F0', '#E2F0FD', '#F3E3CF'];
let selectedNoteColor = NOTE_COLORS[0];

function renderNotes() {
  const notes = UniDB.getNotes().slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const grid = document.getElementById('notesGrid');
  if (!notes.length) {
    grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><div class="empty-emoji">📝</div><h4>Chưa có ghi chú nào</h4><p>Bấm "Thêm ghi chú" để ghi lại ý tưởng của bạn.</p></div>';
    return;
  }
  grid.innerHTML = notes.map(n =>
    '<div class="note-card" style="background:' + n.color + '">' +
      '<div class="note-actions">' +
        '<button class="mini-btn" data-edit-note="' + n.id + '" title="Sửa"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/></svg></button>' +
        '<button class="mini-btn danger" data-del-note="' + n.id + '" title="Xóa"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>' +
      '</div>' +
      '<h4>' + escapeHtml(n.title) + '</h4><p>' + escapeHtml(n.content) + '</p>' +
      '<div class="note-date">' + fmtDateVi(n.createdAt) + '</div></div>'
  ).join('');

  grid.querySelectorAll('[data-del-note]').forEach(btn => btn.addEventListener('click', () => {
    if (confirm('Xóa ghi chú này?')) {
      UniDB.setNotes(UniDB.getNotes().filter(n => n.id !== btn.dataset.delNote));
      toast('Đã xóa ghi chú.');
    }
  }));
  grid.querySelectorAll('[data-edit-note]').forEach(btn => btn.addEventListener('click', () => openNoteModal(btn.dataset.editNote)));
}

function buildNoteColors() {
  const box = document.getElementById('noteColors');
  box.innerHTML = NOTE_COLORS.map(c =>
    '<button type="button" class="color-dot' + (c === selectedNoteColor ? ' selected' : '') + '" data-color="' + c + '" style="background:' + c + '"></button>'
  ).join('');
  box.querySelectorAll('.color-dot').forEach(dot => dot.addEventListener('click', () => {
    selectedNoteColor = dot.dataset.color;
    box.querySelectorAll('.color-dot').forEach(d => d.classList.toggle('selected', d === dot));
  }));
}

function openNoteModal(noteId) {
  const form = document.getElementById('noteForm');
  form.reset();
  document.getElementById('noteId').value = '';
  document.getElementById('noteModalTitle').textContent = 'Thêm ghi chú';
  selectedNoteColor = NOTE_COLORS[0];
  if (noteId) {
    const note = UniDB.getNotes().find(n => n.id === noteId);
    if (!note) return;
    document.getElementById('noteModalTitle').textContent = 'Chỉnh sửa ghi chú';
    document.getElementById('noteId').value = note.id;
    document.getElementById('noteTitle').value = note.title;
    document.getElementById('noteContent').value = note.content;
    selectedNoteColor = note.color;
  }
  buildNoteColors();
  showModal('noteModal');
}

function saveNote() {
  const title = document.getElementById('noteTitle').value.trim();
  const content = document.getElementById('noteContent').value.trim();
  if (!title) { toast('Vui lòng nhập tiêu đề ghi chú!', 'error'); return; }
  const notes = UniDB.getNotes();
  const id = document.getElementById('noteId').value;
  if (id) {
    const note = notes.find(n => n.id === id);
    if (note) { note.title = title; note.content = content; note.color = selectedNoteColor; }
    toast('Đã cập nhật ghi chú!');
  } else {
    notes.push({ id: uid(), title: title, content: content, color: selectedNoteColor, createdAt: todayStr() });
    toast('Yay! Đã thêm ghi chú mới.');
  }
  UniDB.setNotes(notes);
  hideModal('noteModal');
}

/* ---------- 9. SMART CALCULATOR ---------- */
const calc = { current: '0', previous: null, operator: null, waiting: false };

function calcUpdateDisplay() {
  const display = document.getElementById('calcDisplay');
  let val = calc.current;
  // Định dạng số có dấu phẩy nghìn cho dễ đọc
  if (/^-?\d+(\.\d+)?$/.test(val)) {
    const num = parseFloat(val);
    if (!isNaN(num)) val = num.toLocaleString('vi-VN', { maximumFractionDigits: 6 });
  }
  display.textContent = val;
}

function calcInputDigit(d) {
  if (calc.waiting) { calc.current = d; calc.waiting = false; }
  else calc.current = calc.current === '0' ? d : calc.current + d;
  calcUpdateDisplay();
}

function calcSetOperator(op) {
  const input = parseFloat(calc.current);
  if (calc.operator && calc.previous !== null && !calc.waiting) calcCompute();
  calc.previous = parseFloat(calc.current);
  calc.operator = op;
  calc.waiting = true;
}

function calcCompute() {
  const a = calc.previous, b = parseFloat(calc.current);
  if (a === null || b === undefined || isNaN(a) || isNaN(b)) return;
  let result;
  switch (calc.operator) {
    case '+': result = a + b; break;
    case '-': result = a - b; break;
    case '*': result = a * b; break;
    case '/': result = b === 0 ? NaN : a / b; break;
    default: return;
  }
  calc.current = isNaN(result) ? 'Lỗi' : String(Math.round(result * 1000000) / 1000000);
  calc.previous = null; calc.operator = null; calc.waiting = true;
  calcUpdateDisplay();
}

function calcPress(key) {
  if (/\d/.test(key)) calcInputDigit(key);
  else if (key === '.') { if (!calc.current.includes('.')) calc.current += '.'; calcUpdateDisplay(); }
  else if (key === 'C') { calc.current = '0'; calc.previous = null; calc.operator = null; calc.waiting = false; calcUpdateDisplay(); }
  else if (key === '⌫') { calc.current = calc.current.length > 1 ? calc.current.slice(0, -1) : '0'; calcUpdateDisplay(); }
  else if (key === '%') { calc.current = String(parseFloat(calc.current) / 100); calcUpdateDisplay(); }
  else if (key === 'k') { calc.current = String(parseFloat(calc.current) * 1000); calcUpdateDisplay(); }
  else if (key === '=') calcCompute();
  else calcSetOperator(key);
}

/* ---------- 10. QUICK ACTIONS — MODAL GIAO DỊCH / LỊCH / TASK ---------- */
let quickTxType = 'expense';
const EVENT_COLORS = ['#5F6FDB', '#5FA88A', '#C97C8A', '#6B9BD8', '#D9A441', '#C07A63', '#5C9C92', '#B77A9A'];
let selectedEventColor = EVENT_COLORS[0];

function fillCategorySelect() {
  const cats = UniDB.getCategories().filter(c => c.type === quickTxType);
  document.getElementById('txCategory').innerHTML =
    cats.map(c => '<option value="' + c.id + '">' + c.icon + ' ' + escapeHtml(c.name) + '</option>').join('');
}

function setQuickTxType(type) {
  quickTxType = type;
  document.getElementById('txTypeExpense').className = 'type-btn' + (type === 'expense' ? ' active-expense' : '');
  document.getElementById('txTypeIncome').className = 'type-btn' + (type === 'income' ? ' active-income' : '');
  fillCategorySelect();
}

function openTxModal() {
  document.getElementById('txForm').reset();
  fillWalletSelect(document.getElementById('txWallet'), UniDB.getDefaultWallet());
  document.getElementById('txId').value = '';
  document.getElementById('txDate').value = todayStr();
  document.getElementById('txModalTitle').textContent = 'Thêm giao dịch';
  setQuickTxType('expense');
  showModal('txModal');
}

function saveQuickTx() {
  const name = document.getElementById('txName').value.trim();
  const amount = Number(document.getElementById('txAmount').value);
  const date = document.getElementById('txDate').value;
  if (!name || !amount || !date) { toast('Vui lòng điền đủ tên, số tiền và ngày!', 'error'); return; }
  const txs = UniDB.getTransactions();
  txs.push({
    id: uid(), name: name, amount: amount, type: quickTxType, date: date,
    categoryId: document.getElementById('txCategory').value,
    wallet: document.getElementById('txWallet').value,
    note: document.getElementById('txNote').value.trim(), tags: []
  });
  UniDB.setTransactions(txs);
  hideModal('txModal');
  toast(quickTxType === 'income' ? 'Yay! Đã thêm khoản thu mới.' : 'Đã thêm giao dịch chi tiêu.');
}

function buildEventColors() {
  const box = document.getElementById('eventColors');
  box.innerHTML = EVENT_COLORS.map(c =>
    '<button type="button" class="color-dot' + (c === selectedEventColor ? ' selected' : '') + '" data-color="' + c + '" style="background:' + c + '"></button>'
  ).join('');
  box.querySelectorAll('.color-dot').forEach(dot => dot.addEventListener('click', () => {
    selectedEventColor = dot.dataset.color;
    box.querySelectorAll('.color-dot').forEach(d => d.classList.toggle('selected', d === dot));
  }));
}

function openEventModal() {
  document.getElementById('eventForm').reset();
  document.getElementById('eventId').value = '';
  document.getElementById('eventDate').value = todayStr();
  document.getElementById('eventStart').value = '08:00';
  document.getElementById('eventEnd').value = '09:00';
  document.getElementById('eventModalTitle').textContent = 'Thêm lịch trình';
  selectedEventColor = EVENT_COLORS[0];
  buildEventColors();
  showModal('eventModal');
}

function saveQuickEvent() {
  const title = document.getElementById('eventTitle').value.trim();
  const date = document.getElementById('eventDate').value;
  const start = document.getElementById('eventStart').value;
  const end = document.getElementById('eventEnd').value;
  if (!title || !date || !start || !end) { toast('Vui lòng điền đủ thông tin lịch trình!', 'error'); return; }
  const events = UniDB.getEvents();
  events.push({
    id: uid(), title: title, date: date, start: start, end: end,
    type: document.getElementById('eventType').value,
    color: selectedEventColor,
    location: document.getElementById('eventLocation').value.trim(),
    desc: '', allDay: false, reminder: '15m'
  });
  UniDB.setEvents(events);
  hideModal('eventModal');
  toast('Yay! Đã thêm lịch trình mới.');
}

function openTaskModal() {
  document.getElementById('taskForm').reset();
  document.getElementById('taskDeadline').value = todayStr();
  showModal('taskModal');
}

function saveQuickTask() {
  const title = document.getElementById('taskTitle').value.trim();
  const deadline = document.getElementById('taskDeadline').value;
  if (!title || !deadline) { toast('Vui lòng nhập tên công việc và deadline!', 'error'); return; }
  const tasks = UniDB.getTasks();
  tasks.push({
    id: uid(), title: title, deadline: deadline,
    priority: document.getElementById('taskPriority').value,
    subject: document.getElementById('taskSubject').value.trim(), done: false
  });
  UniDB.setTasks(tasks);
  hideModal('taskModal');
  toast('Yay! Bạn đã thêm một nhiệm vụ mới.');
}

/* ---------- 11. KHỞI TẠO TRANG CHỦ ---------- */
function renderDashboard() {
  renderWelcome();
  renderFinancial();
  renderStudy();
  renderTodayTimeline();
  renderUpcoming();
  renderProductivity();
  renderNotes();
  scheduleDashboardMasonry();
}

let dashboardMasonryFrame = 0;
let dashboardMasonryObserver = null;

function scheduleDashboardMasonry() {
  if (dashboardMasonryFrame) cancelAnimationFrame(dashboardMasonryFrame);
  dashboardMasonryFrame = requestAnimationFrame(() => {
    dashboardMasonryFrame = 0;
    const grid = document.getElementById('dashboardMasonry');
    if (!grid) return;
    const styles = getComputedStyle(grid);
    const rowHeight = parseFloat(styles.gridAutoRows) || 1;
    const rowGap = parseFloat(styles.rowGap) || 0;
    grid.querySelectorAll('.dashboard-masonry-contents > .card, .dashboard-masonry-contents > .dashboard-tools').forEach(item => {
      const height = item.getBoundingClientRect().height;
      const rowSpan = Math.max(1, Math.ceil((height + rowGap) / (rowHeight + rowGap)));
      item.style.gridRowEnd = 'span ' + rowSpan;
    });
  });
}

function initDashboardMasonry() {
  const grid = document.getElementById('dashboardMasonry');
  if (!grid) return;
  const cards = grid.querySelectorAll('.dashboard-masonry-contents > .card, .dashboard-masonry-contents > .dashboard-tools');
  if ('ResizeObserver' in window) {
    dashboardMasonryObserver = new ResizeObserver(scheduleDashboardMasonry);
    cards.forEach(card => dashboardMasonryObserver.observe(card));
  }
  window.addEventListener('resize', scheduleDashboardMasonry);
  document.addEventListener('unispace:languagechange', scheduleDashboardMasonry);
  scheduleDashboardMasonry();
}

document.addEventListener('DOMContentLoaded', function () {
  initCommunityQuotes();
  renderDashboard();
  initDemoLogin();
  initDashboardMasonry();

  // Cập nhật tự động khi dữ liệu thay đổi ở bất kỳ trang nào
  window.addEventListener('unispace:change', renderDashboard);
  window.addEventListener('unispace:themechange', drawFinanceChart);
  document.addEventListener('unispace:languagechange', () => {
    updateAccountDisplay(localStorage.getItem(USER_NAME_KEY) || 'Student A');
    renderWelcome();
  });
  window.setInterval(renderWelcome, 60_000);

  // Quick Actions
  document.querySelectorAll('.qa-btn').forEach(btn => btn.addEventListener('click', () => {
    const action = btn.dataset.qa;
    if (action === 'transaction') openTxModal();
    else if (action === 'schedule') openEventModal();
    else if (action === 'task') openTaskModal();
    else if (action === 'note') openNoteModal();
    else if (action === 'group') window.location.href = 'expense.html#group';
    else if (action === 'calculator') {
      document.getElementById('calcDisplay').scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast('Máy tính đã sẵn sàng! Bấm k để nhân 1.000.', 'info');
    }
  }));

  // Form giao dịch nhanh
  document.getElementById('txTypeExpense').addEventListener('click', () => setQuickTxType('expense'));
  document.getElementById('txTypeIncome').addEventListener('click', () => setQuickTxType('income'));
  document.getElementById('txSaveBtn').addEventListener('click', saveQuickTx);
  document.getElementById('txForm').addEventListener('submit', e => { e.preventDefault(); saveQuickTx(); });

  // Form lịch nhanh
  document.getElementById('eventSaveBtn').addEventListener('click', saveQuickEvent);
  document.getElementById('eventForm').addEventListener('submit', e => { e.preventDefault(); saveQuickEvent(); });

  // Form task nhanh
  document.getElementById('taskSaveBtn').addEventListener('click', saveQuickTask);
  document.getElementById('taskForm').addEventListener('submit', e => { e.preventDefault(); saveQuickTask(); });

  // Notes
  document.getElementById('addNoteBtn').addEventListener('click', () => openNoteModal());
  document.getElementById('noteSaveBtn').addEventListener('click', saveNote);
  document.getElementById('noteForm').addEventListener('submit', e => { e.preventDefault(); saveNote(); });

  // Calculator
  document.getElementById('calcGrid').addEventListener('click', e => {
    const btn = e.target.closest('.calc-btn');
    if (btn) calcPress(btn.dataset.key);
  });
  calcUpdateDisplay();
});
