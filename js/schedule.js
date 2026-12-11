'use strict';

/* ---------- 1. HẰNG SỐ & TRẠNG THÁI ---------- */
const HOUR_START = 6;          // Giờ bắt đầu lưới thời gian
const HOUR_END = 23;           // Giờ kết thúc lưới thời gian
const SLOT_HEIGHT = 52;        // Chiều cao mỗi ô giờ (px)
const RECURRENCE_WEEKS = 12;   // Sự kiện lặp được sinh sẵn cho 12 tuần
const DAY_COPY_MIME = 'application/x-unispace-day';
const EVENT_COPY_MIME = 'application/x-unispace-event-copy';

const EVENT_TYPES = {
  study:    { name: 'Lịch học',      icon: '📚', color: '#5F6FDB' },
  homework: { name: 'Bài tập',       icon: '✏️', color: '#5FA88A' },
  deadline: { name: 'Deadline',      icon: '⏰', color: '#C07A63' },
  exam:     { name: 'Thi cử',        icon: '📝', color: '#B77A9A' },
  work:     { name: 'Làm thêm',      icon: '💼', color: '#5C9C92' },
  personal: { name: 'Cá nhân',       icon: '🌿', color: '#6B9BD8' },
  fun:      { name: 'Giải trí',      icon: '🎉', color: '#C97C8A' },
  group:    { name: 'Sự kiện nhóm',  icon: '👥', color: '#D9A441' }
};
const EVENT_COLORS = ['#5F6FDB', '#5FA88A', '#C97C8A', '#6B9BD8', '#D9A441', '#C07A63', '#5C9C92', '#B77A9A'];

const calState = {
  view: 'week',                       // Chế độ xem hiện tại
  anchor: todayStr(),                 // Ngày neo (ngày/tháng đang xem)
  search: '',                         // Từ khóa tìm kiếm
  hiddenTypes: new Set(),             // Loại sự kiện đang ẩn
  miniMonth: null                     // Tháng của mini calendar
};
let selectedEventColor = EVENT_COLORS[0];
let selectedCustomDays = new Set();
let detailEventId = null;
let pendingImport = null;
let suppressCalendarClickUntil = 0;

/* ---------- 2. HÀM TIỆN ÍCH THỜI GIAN ---------- */
function timeToMinutes(t) {
  const [h, m] = String(t || '00:00').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}
function minutesToTime(mins) {
  const h = Math.floor(mins / 60), m = mins % 60;
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}
/** Thứ 2 của tuần chứa ngày cho trước (tuần bắt đầu thứ 2) */
function mondayOf(dateStr) {
  const d = parseDateStr(dateStr);
  const dow = (d.getDay() + 6) % 7; // Thứ 2 = 0
  d.setDate(d.getDate() - dow);
  return toDateStr(d);
}
function weekDates(dateStr) {
  const mon = mondayOf(dateStr);
  return Array.from({ length: 7 }, (_, i) => addDaysStr(mon, i));
}
function monthGridDates(dateStr) {
  const d = parseDateStr(dateStr);
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  const start = mondayOf(toDateStr(first));
  return Array.from({ length: 42 }, (_, i) => addDaysStr(start, i));
}

/* ---------- 3. LỌC SỰ KIỆN ---------- */
function visibleEvents() {
  return UniDB.getEvents().filter(e => {
    if (calState.hiddenTypes.has(e.type)) return false;
    if (calState.search) {
      const hay = (e.title + ' ' + (e.location || '') + ' ' + (e.desc || '')).toLowerCase();
      if (!hay.includes(calState.search.toLowerCase())) return false;
    }
    return true;
  });
}
function eventsOn(dateStr) {
  return visibleEvents().filter(e => e.date === dateStr)
    .sort((a, b) => (a.allDay ? '00:00' : a.start).localeCompare(b.allDay ? '00:00' : b.start));
}

/* ---------- 4. MINI CALENDAR ---------- */
function renderMiniCalendar() {
  const anchor = parseDateStr(calState.miniMonth || calState.anchor);
  const year = anchor.getFullYear(), month = anchor.getMonth();
  const monthNames = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'];
  document.getElementById('miniMonthLabel').textContent = monthNames[month] + ' ' + year;

  const first = new Date(year, month, 1);
  const start = mondayOf(toDateStr(first));
  const today = todayStr();
  const eventDates = new Set(UniDB.getEvents().map(e => e.date));

  let html = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(d => '<span class="mc-dow">' + d + '</span>').join('');
  for (let i = 0; i < 42; i++) {
    const dateStr = addDaysStr(start, i);
    const d = parseDateStr(dateStr);
    const cls = ['mc-day'];
    if (d.getMonth() !== month) cls.push('other-month');
    if (dateStr === today) cls.push('today');
    if (dateStr === calState.anchor) cls.push('selected');
    if (eventDates.has(dateStr)) cls.push('has-event');
    html += '<button class="' + cls.join(' ') + '" data-date="' + dateStr + '">' + d.getDate() + '</button>';
  }
  const box = document.getElementById('miniCal');
  box.innerHTML = html;
  box.querySelectorAll('.mc-day').forEach(btn => btn.addEventListener('click', () => {
    calState.anchor = btn.dataset.date;
    calState.miniMonth = btn.dataset.date;
    renderCalendar();
  }));
}

/* ---------- 5. LỌC THEO LOẠI SỰ KIỆN ---------- */
function renderTypeFilters() {
  const events = UniDB.getEvents();
  const box = document.getElementById('typeFilters');
  box.innerHTML = Object.entries(EVENT_TYPES).map(([key, info]) => {
    const count = events.filter(e => e.type === key).length;
    const off = calState.hiddenTypes.has(key);
    return '<div class="type-filter-item' + (off ? ' off' : '') + '" data-type="' + key + '">' +
      '<span class="tf-dot" style="background:' + info.color + '"></span>' +
      '<span>' + info.icon + ' ' + info.name + '</span>' +
      '<span class="tf-count">' + count + '</span></div>';
  }).join('');
  box.querySelectorAll('.type-filter-item').forEach(item => item.addEventListener('click', () => {
    const type = item.dataset.type;
    if (calState.hiddenTypes.has(type)) calState.hiddenTypes.delete(type);
    else calState.hiddenTypes.add(type);
    renderCalendar();
  }));
}

/* ---------- 6. TASK MANAGER ---------- */
function renderTasks() {
  const tasks = UniDB.getTasks().slice().sort((a, b) => a.deadline.localeCompare(b.deadline));
  const box = document.getElementById('taskList');
  if (!tasks.length) {
    box.innerHTML = '<div class="empty-state" style="padding:18px"><div class="empty-emoji">✅</div><h4>Chưa có công việc</h4><p>Thêm việc đầu tiên của bạn!</p></div>';
    return;
  }
  const prioNames = { low: 'Thấp', medium: 'Trung bình', high: 'Cao' };
  box.innerHTML = tasks.map(t =>
    '<div class="task-item">' +
      '<button class="task-check' + (t.done ? ' done' : '') + '" data-task-toggle="' + t.id + '" title="Đánh dấu hoàn thành">' + (t.done ? '✓' : '') + '</button>' +
      '<div class="task-info"><div class="task-title' + (t.done ? ' done' : '') + '">' + escapeHtml(t.title) + '</div>' +
      '<div class="task-meta"><span>⏰ ' + fmtDateVi(t.deadline) + '</span>' +
      '<span class="prio prio-' + t.priority + '">' + prioNames[t.priority] + '</span>' +
      (t.subject ? '<span>📚 ' + escapeHtml(t.subject) + '</span>' : '') + '</div></div>' +
      '<button class="mini-btn danger" data-task-del="' + t.id + '" title="Xóa"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>' +
      '</div>').join('');

  box.querySelectorAll('[data-task-toggle]').forEach(b => b.addEventListener('click', () => {
    const tasks = UniDB.getTasks();
    const t = tasks.find(x => x.id === b.dataset.taskToggle);
    if (t) {
      t.done = !t.done;
      UniDB.setTasks(tasks);
      if (t.done) toast('Yay! Bạn đã hoàn thành nhiệm vụ. 🎉');
    }
  }));
  box.querySelectorAll('[data-task-del]').forEach(b => b.addEventListener('click', () => {
    if (confirm('Xóa công việc này?')) {
      UniDB.setTasks(UniDB.getTasks().filter(t => t.id !== b.dataset.taskDel));
      toast('Đã xóa công việc.');
    }
  }));
}

function openTaskModal(taskId) {
  const form = document.getElementById('taskForm');
  form.reset();
  document.getElementById('taskId').value = '';
  document.getElementById('taskModalTitle').textContent = 'Thêm công việc';
  document.getElementById('taskDeadline').value = calState.anchor;
  if (taskId) {
    const t = UniDB.getTasks().find(x => x.id === taskId);
    if (!t) return;
    document.getElementById('taskModalTitle').textContent = 'Chỉnh sửa công việc';
    document.getElementById('taskId').value = t.id;
    document.getElementById('taskTitle').value = t.title;
    document.getElementById('taskDeadline').value = t.deadline;
    document.getElementById('taskPriority').value = t.priority;
    document.getElementById('taskSubject').value = t.subject || '';
  }
  showModal('taskModal');
}

function saveTask() {
  const title = document.getElementById('taskTitle').value.trim();
  const deadline = document.getElementById('taskDeadline').value;
  if (!title || !deadline) { toast('Vui lòng nhập tên công việc và deadline!', 'error'); return; }
  const tasks = UniDB.getTasks();
  const id = document.getElementById('taskId').value;
  const data = {
    title: title, deadline: deadline,
    priority: document.getElementById('taskPriority').value,
    subject: document.getElementById('taskSubject').value.trim()
  };
  if (id) {
    const t = tasks.find(x => x.id === id);
    if (t) Object.assign(t, data);
    toast('Đã cập nhật công việc!');
  } else {
    tasks.push(Object.assign({ id: uid(), done: false }, data));
    toast('Yay! Đã thêm công việc mới.');
  }
  UniDB.setTasks(tasks);
  hideModal('taskModal');
}

/* ---------- 7. RENDER CÁC CHẾ ĐỘ XEM ---------- */
function renderCalendar() {
  renderMiniCalendar();
  renderTypeFilters();
  renderTasks();

  // Chuyển chế độ xem
  document.querySelectorAll('#viewSwitch button').forEach(b => b.classList.toggle('active', b.dataset.view === calState.view));
  ['day', 'week', 'month', 'agenda'].forEach(v => {
    document.getElementById('view' + v.charAt(0).toUpperCase() + v.slice(1)).classList.toggle('active', v === calState.view);
  });

  const anchor = calState.anchor;
  if (calState.view === 'day') renderDayView(anchor);
  else if (calState.view === 'week') renderWeekView(anchor);
  else if (calState.view === 'month') renderMonthView(anchor);
  else renderAgendaView(anchor);
}

function calTitleText() {
  const d = parseDateStr(calState.anchor);
  const monthNames = ['tháng 1', 'tháng 2', 'tháng 3', 'tháng 4', 'tháng 5', 'tháng 6', 'tháng 7', 'tháng 8', 'tháng 9', 'tháng 10', 'tháng 11', 'tháng 12'];
  if (calState.view === 'day') return fmtDateFull(calState.anchor);
  if (calState.view === 'week') {
    const dates = weekDates(calState.anchor);
    return fmtDateVi(dates[0]) + ' – ' + fmtDateVi(dates[6]) + ' / ' + d.getFullYear();
  }
  if (calState.view === 'month') return monthNames[d.getMonth()] + ' ' + d.getFullYear();
  return 'Lịch trình sắp tới';
}

/** Tạo HTML khối sự kiện cho lưới giờ (week/day) */
function eventBlockHtml(e) {
  const startMin = timeToMinutes(e.start);
  const endMin = timeToMinutes(e.end);
  const top = (startMin - HOUR_START * 60) / 60 * SLOT_HEIGHT;
  const height = Math.max(24, (endMin - startMin) / 60 * SLOT_HEIGHT);
  return '<div class="cal-event" draggable="true" data-event="' + e.id + '" ' +
    'style="top:' + top + 'px;height:' + height + 'px;background:' + e.color + '">' +
    '<div class="ce-title">' + escapeHtml(e.title) + '</div>' +
    '<div class="ce-time">' + e.start + ' – ' + e.end + '</div></div>';
}

/** Render lưới giờ dùng chung cho Day & Week view */
function renderTimeGrid(boxId, dates) {
  const today = todayStr();
  const hours = [];
  for (let h = HOUR_START; h <= HOUR_END; h++) hours.push(h);

  let html = '<div class="cal-head-row"><div></div><div class="cal-head-days ' + (dates.length === 1 ? 'day' : 'week') + '">';
  dates.forEach(dateStr => {
    const d = parseDateStr(dateStr);
    html += '<div class="cal-head-day' + (dateStr === today ? ' today' : '') + '" data-date="' + dateStr + '" draggable="true" title="Giữ Ctrl và kéo ngày này sang ngày khác để sao chép lịch cả ngày">' +
      '<div class="chd-dow">' + weekdayVi(dateStr) + '</div>' +
      '<span class="chd-num">' + d.getDate() + '</span></div>';
  });
  html += '</div></div>';

  // Hàng sự kiện cả ngày
  html += '<div class="allday-row"><div class="allday-label">Cả ngày</div><div class="allday-days ' + (dates.length === 1 ? 'day' : 'week') + '">';
  dates.forEach(dateStr => {
    const allDayEvents = eventsOn(dateStr).filter(e => e.allDay);
    html += '<div class="day-col' + (dateStr === today ? ' today-col' : '') + '" data-date="' + dateStr + '">' +
      allDayEvents.map(e => '<div class="cal-event allday-event" draggable="true" data-event="' + e.id + '" style="background:' + e.color + '">' +
        '<div class="ce-title">' + escapeHtml(e.title) + '</div></div>').join('') + '</div>';
  });
  html += '</div></div>';

  // Lưới giờ
  html += '<div class="time-grid"><div class="time-gutter">' +
    hours.map(h => '<div class="tg-hour">' + String(h).padStart(2, '0') + ':00</div>').join('') +
    '</div><div class="days-area ' + (dates.length === 1 ? 'day' : 'week') + '">';
  dates.forEach(dateStr => {
    html += '<div class="day-col' + (dateStr === today ? ' today-col' : '') + '" data-date="' + dateStr + '">';
    for (let h = HOUR_START; h < HOUR_END; h++) {
      html += '<div class="slot" data-date="' + dateStr + '" data-hour="' + h + '"></div>';
    }
    // Sự kiện có giờ
    eventsOn(dateStr).filter(e => !e.allDay).forEach(e => { html += eventBlockHtml(e); });
    // Đường kẻ giờ hiện tại
    if (dateStr === today) {
      const now = new Date();
      const nowMin = now.getHours() * 60 + now.getMinutes();
      if (nowMin >= HOUR_START * 60 && nowMin <= HOUR_END * 60) {
        const top = (nowMin - HOUR_START * 60) / 60 * SLOT_HEIGHT;
        html += '<div class="now-line" style="top:' + top + 'px"></div>';
      }
    }
    html += '</div>';
  });
  html += '</div></div>';

  const box = document.getElementById(boxId);
  box.innerHTML = html;
  document.getElementById('calTitle').textContent = calTitleText();
  bindTimeGridEvents(box);
}

function renderDayView(dateStr) { renderTimeGrid('viewDay', [dateStr]); }
function renderWeekView(dateStr) { renderTimeGrid('viewWeek', weekDates(dateStr)); }

/** Month View */
function renderMonthView(dateStr) {
  const dates = monthGridDates(dateStr);
  const today = todayStr();
  const month = parseDateStr(dateStr).getMonth();
  let html = '<div class="month-grid">' +
    ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ Nhật'].map(d => '<div class="month-dow">' + d + '</div>').join('');
  dates.forEach(ds => {
    const d = parseDateStr(ds);
    const dayEvents = eventsOn(ds);
    const shown = dayEvents.slice(0, 3);
    html += '<div class="month-cell' + (d.getMonth() !== month ? ' other-month' : '') + (ds === today ? ' today-cell' : '') + '" data-date="' + ds + '" draggable="true" title="Giữ Ctrl và kéo ngày này sang ngày khác để sao chép lịch cả ngày">' +
      '<span class="mc-num">' + d.getDate() + '</span>' +
      '<div class="month-events">' +
      shown.map(e => '<div class="month-event-chip" data-event="' + e.id + '" style="background:' + e.color + '">' + (e.allDay ? '' : e.start + ' ') + escapeHtml(e.title) + '</div>').join('') +
      (dayEvents.length > 3 ? '<span class="month-more">+' + (dayEvents.length - 3) + ' sự kiện nữa</span>' : '') +
      '</div></div>';
  });
  html += '</div>';
  const box = document.getElementById('viewMonth');
  box.innerHTML = html;
  document.getElementById('calTitle').textContent = calTitleText();

  // Ctrl + kéo ô ngày sang ngày khác -> sao chép toàn bộ lịch trong ngày
  box.querySelectorAll('.month-cell').forEach(cell => {
    cell.addEventListener('click', e => {
      if (Date.now() < suppressCalendarClickUntil) { e.preventDefault(); return; }
      if (e.target.closest('.month-event-chip')) return;
      openEventModal(null, cell.dataset.date);
    });
    cell.addEventListener('dragstart', e => {
      if (!e.ctrlKey) { e.preventDefault(); return; }
      e.dataTransfer.setData(DAY_COPY_MIME, cell.dataset.date);
      e.dataTransfer.setData('text/plain', 'copy-day:' + cell.dataset.date);
      e.dataTransfer.effectAllowed = 'copy';
      cell.classList.add('copying-day');
    });
    cell.addEventListener('dragend', () => {
      cell.classList.remove('copying-day');
      suppressCalendarClickUntil = Date.now() + 500;
    });
    cell.addEventListener('dragover', e => {
      if (!Array.from(e.dataTransfer.types || []).includes(DAY_COPY_MIME)) return;
      e.preventDefault(); cell.classList.add('copy-target');
    });
    cell.addEventListener('dragleave', () => cell.classList.remove('copy-target'));
    cell.addEventListener('drop', e => {
      const sourceDate = e.dataTransfer.getData(DAY_COPY_MIME);
      if (!sourceDate) return;
      e.preventDefault(); e.stopPropagation(); cell.classList.remove('copy-target');
      copyDaySchedule(sourceDate, cell.dataset.date);
    });
  });
  box.querySelectorAll('.month-event-chip').forEach(chip => chip.addEventListener('click', e => {
    e.stopPropagation();
    showEventDetail(chip.dataset.event);
  }));
}

/** Agenda View — danh sách theo ngày */
function renderAgendaView(dateStr) {
  const start = calState.search ? addDaysStr(todayStr(), -30) : dateStr;
  const all = visibleEvents()
    .filter(e => e.date >= start)
    .sort((a, b) => (a.date + (a.allDay ? '00:00' : a.start)).localeCompare(b.date + (b.allDay ? '00:00' : b.start)));
  const byDate = {};
  all.forEach(e => { (byDate[e.date] = byDate[e.date] || []).push(e); });
  const dateKeys = Object.keys(byDate).sort().slice(0, 30);

  const box = document.getElementById('viewAgenda');
  if (!dateKeys.length) {
    box.innerHTML = '<div class="empty-state"><div class="empty-emoji">🗓️</div><h4>Không có sự kiện nào</h4><p>Tạo sự kiện mới để bắt đầu nhé!</p></div>';
  } else {
    const monthNames = ['Thg 1', 'Thg 2', 'Thg 3', 'Thg 4', 'Thg 5', 'Thg 6', 'Thg 7', 'Thg 8', 'Thg 9', 'Thg 10', 'Thg 11', 'Thg 12'];
    box.innerHTML = dateKeys.map(ds => {
      const d = parseDateStr(ds);
      return '<div class="agenda-day">' +
        '<div class="agenda-day-head"><div class="agenda-date-badge"><b>' + d.getDate() + '</b><span>' + monthNames[d.getMonth()] + '</span></div>' +
        '<div><h4>' + weekdayVi(ds) + '</h4><p>' + fmtDateVi(ds) + ' • ' + byDate[ds].length + ' sự kiện</p></div></div>' +
        byDate[ds].map(e =>
          '<div class="agenda-item" data-event="' + e.id + '">' +
          '<span class="ai-dot" style="background:' + e.color + '"></span>' +
          '<span class="ai-time">' + (e.allDay ? 'Cả ngày' : e.start + ' – ' + e.end) + '</span>' +
          '<span class="ai-title">' + escapeHtml(e.title) + '</span>' +
          (e.location ? '<span class="ai-loc">📍 ' + escapeHtml(e.location) + '</span>' : '') +
          '</div>').join('') + '</div>';
    }).join('');
    box.querySelectorAll('.agenda-item').forEach(item => item.addEventListener('click', () => showEventDetail(item.dataset.event)));
  }
  document.getElementById('calTitle').textContent = calTitleText();
}

/* ---------- 8. TƯƠNG TÁC LƯỚI GIỜ: TẠO MỚI, KÉO THẢ, XEM CHI TIẾT ---------- */
/**
 * Sao chép toàn bộ lịch trong một ngày sang ngày đích.
 * Các thuộc tính sự kiện (giờ, loại, màu, nhắc nhở, địa điểm, mô tả,
 * cả ngày và cấu hình lặp) được giữ lại; chỉ tạo ID/series mới.
 * Tasks có deadline trong ngày cũng được nhân bản, đặt trạng thái chưa hoàn thành.
 */
function copyDaySchedule(sourceDate, targetDate) {
  const english = localStorage.getItem('unispace_language') === 'en';
  if (!sourceDate || !targetDate || sourceDate === targetDate) {
    if (sourceDate === targetDate) toast(english ? 'Drop onto a different date to copy this schedule.' : 'Hãy thả vào một ngày khác ngày nguồn để sao chép.', 'info');
    return;
  }

  const sourceEvents = UniDB.getEvents().filter(event => event.date === sourceDate);
  const sourceTasks = UniDB.getTasks().filter(task => task.deadline === sourceDate);
  if (!sourceEvents.length && !sourceTasks.length) {
    toast(english ? 'There are no events or tasks to copy from this date.' : 'Ngày nguồn không có lịch trình hoặc công việc để sao chép.', 'info');
    return;
  }

  const seriesIds = new Map();
  const copiedEvents = sourceEvents.map(event => {
    const copy = JSON.parse(JSON.stringify(event));
    copy.id = uid();
    copy.date = targetDate;
    if (event.seriesId) {
      if (!seriesIds.has(event.seriesId)) seriesIds.set(event.seriesId, uid());
      copy.seriesId = seriesIds.get(event.seriesId);
    }
    return copy;
  });

  const copiedTasks = sourceTasks.map(task => {
    const copy = JSON.parse(JSON.stringify(task));
    copy.id = uid();
    copy.deadline = targetDate;
    copy.done = false;
    return copy;
  });

  if (copiedEvents.length) UniDB.setEvents(UniDB.getEvents().concat(copiedEvents));
  if (copiedTasks.length) UniDB.setTasks(UniDB.getTasks().concat(copiedTasks));
  toast(english
    ? 'Copied ' + copiedEvents.length + ' event(s) and ' + copiedTasks.length + ' task(s) to ' + fmtDateVi(targetDate) + '.'
    : 'Đã sao chép ' + copiedEvents.length + ' sự kiện và ' + copiedTasks.length + ' công việc sang ' + fmtDateVi(targetDate) + '.');
}

function copyEventToDate(eventId, targetDate) {
  const source = UniDB.getEvents().find(event => event.id === eventId);
  if (!source || !targetDate) return;
  if (source.date === targetDate) {
    toast(localStorage.getItem('unispace_language') === 'en' ? 'Choose a different date to copy this event.' : 'Hãy chọn ngày khác để sao chép sự kiện.', 'info');
    return;
  }
  const copy = JSON.parse(JSON.stringify(source));
  copy.id = uid();
  copy.date = targetDate;
  if (copy.seriesId) copy.seriesId = uid();
  UniDB.setEvents(UniDB.getEvents().concat(copy));
  const english = localStorage.getItem('unispace_language') === 'en';
  toast(english ? 'Copied “' + copy.title + '” to ' + fmtDateVi(targetDate) + '.' : 'Đã sao chép “' + copy.title + '” sang ' + fmtDateVi(targetDate) + '.');
}

function bindTimeGridEvents(box) {
  // Bấm vào ô trống -> tạo sự kiện tại giờ đó
  box.querySelectorAll('.slot').forEach(slot => slot.addEventListener('click', () => {
    const hour = Number(slot.dataset.hour);
    openEventModal(null, slot.dataset.date, minutesToTime(hour * 60), minutesToTime(hour * 60 + 60));
  }));

  // Bấm vào tiêu đề ngày -> chuyển sang Day View; giữ Ctrl + kéo để sao chép cả ngày
  box.querySelectorAll('.cal-head-day').forEach(head => {
    head.addEventListener('click', e => {
      if (Date.now() < suppressCalendarClickUntil) { e.preventDefault(); return; }
      calState.anchor = head.dataset.date;
      calState.view = 'day';
      renderCalendar();
    });
    head.addEventListener('dragstart', e => {
      if (!e.ctrlKey) { e.preventDefault(); return; }
      e.dataTransfer.setData(DAY_COPY_MIME, head.dataset.date);
      e.dataTransfer.setData('text/plain', 'copy-day:' + head.dataset.date);
      e.dataTransfer.effectAllowed = 'copy';
      head.classList.add('copying-day');
    });
    head.addEventListener('dragend', () => {
      head.classList.remove('copying-day');
      suppressCalendarClickUntil = Date.now() + 500;
    });
  });

  // Sự kiện: bấm để xem chi tiết, kéo thả để đổi thời gian
  box.querySelectorAll('.cal-event').forEach(el => {
    el.addEventListener('click', e => {
      e.stopPropagation();
      showEventDetail(el.dataset.event);
    });
    el.addEventListener('dragstart', e => {
      e.dataTransfer.setData('text/plain', el.dataset.event);
      if (e.ctrlKey) {
        e.dataTransfer.setData(EVENT_COPY_MIME, '1');
        e.dataTransfer.effectAllowed = 'copy';
      } else {
        e.dataTransfer.effectAllowed = 'move';
      }
      el.classList.add('dragging');
    });
    el.addEventListener('dragend', () => el.classList.remove('dragging'));
  });

  // Vùng thả: cột ngày
  box.querySelectorAll('.day-col').forEach(col => {
    col.addEventListener('dragover', e => {
      e.preventDefault();
      const isCopy = Array.from(e.dataTransfer.types || []).includes(DAY_COPY_MIME);
      col.classList.toggle('copy-target', isCopy);
      col.classList.toggle('drop-target', !isCopy);
    });
    col.addEventListener('dragleave', () => col.classList.remove('drop-target', 'copy-target'));
    col.addEventListener('drop', e => {
      e.preventDefault();
      col.classList.remove('drop-target', 'copy-target');
      const sourceDate = e.dataTransfer.getData(DAY_COPY_MIME);
      if (sourceDate) {
        copyDaySchedule(sourceDate, col.dataset.date);
        return;
      }
      const eventId = e.dataTransfer.getData('text/plain');
      if (e.dataTransfer.getData(EVENT_COPY_MIME) === '1') {
        copyEventToDate(eventId, col.dataset.date);
        return;
      }
      const event = UniDB.getEvents().find(ev => ev.id === eventId);
      if (!event) return;
      const rect = col.getBoundingClientRect();
      const offsetY = e.clientY - rect.top;
      // Trừ đi chiều cao hàng "cả ngày" nếu có
      const allDayHeight = col.querySelectorAll('.allday-event').length * 30 + 8;
      const minutes = HOUR_START * 60 + Math.max(0, Math.round((offsetY - allDayHeight) / SLOT_HEIGHT * 60 / 30) * 30);
      const duration = timeToMinutes(event.end) - timeToMinutes(event.start);
      const events = UniDB.getEvents();
      const ev = events.find(x => x.id === eventId);
      ev.date = col.dataset.date;
      if (!ev.allDay) {
        ev.start = minutesToTime(Math.min(minutes, HOUR_END * 60 - duration));
        ev.end = minutesToTime(timeToMinutes(ev.start) + duration);
      }
      UniDB.setEvents(events);
      toast('Đã di chuyển sự kiện "' + ev.title + '" đến ' + fmtDateVi(ev.date) + ' ' + (ev.allDay ? '' : ev.start) + '.');
    });
  });
}

/* ---------- 9. MODAL SỰ KIỆN: TẠO / SỬA / XÓA / SAO CHÉP ---------- */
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

function openEventModal(eventId, dateStr, startStr, endStr) {
  const form = document.getElementById('eventForm');
  form.reset();
  document.getElementById('eventId').value = '';
  document.getElementById('eventModalTitle').textContent = 'Tạo sự kiện';
  document.getElementById('eventDeleteBtn').style.display = 'none';
  document.getElementById('eventDate').value = dateStr || calState.anchor;
  document.getElementById('eventStart').value = startStr || '08:00';
  document.getElementById('eventEnd').value = endStr || '09:00';
  document.getElementById('eventRecurrence').value = 'none';
  document.getElementById('customDaysBox').style.display = 'none';
  document.getElementById('recurrenceHint').style.display = 'none';
  selectedCustomDays = new Set();
  document.querySelectorAll('#customDays button').forEach(b => b.classList.remove('selected'));
  selectedEventColor = EVENT_COLORS[0];

  if (eventId) {
    const e = UniDB.getEvents().find(x => x.id === eventId);
    if (!e) return;
    document.getElementById('eventModalTitle').textContent = 'Chỉnh sửa sự kiện';
    document.getElementById('eventDeleteBtn').style.display = 'inline-flex';
    document.getElementById('eventId').value = e.id;
    document.getElementById('eventTitle').value = e.title;
    document.getElementById('eventDate').value = e.date;
    document.getElementById('eventType').value = e.type;
    document.getElementById('eventStart').value = e.start;
    document.getElementById('eventEnd').value = e.end;
    document.getElementById('eventAllDay').checked = !!e.allDay;
    document.getElementById('eventReminder').value = e.reminder || '15m';
    document.getElementById('eventLocation').value = e.location || '';
    document.getElementById('eventDesc').value = e.desc || '';
    selectedEventColor = e.color || EVENT_COLORS[0];
  }
  buildEventColors();
  showModal('eventModal');
}

/** Sinh các buổi lặp lại từ sự kiện gốc */
function expandRecurrence(base, mode, customDays) {
  const instances = [];
  const seriesId = uid();
  for (let i = 0; i < RECURRENCE_WEEKS * 7; i++) {
    let date = null;
    if (mode === 'daily') date = addDaysStr(base.date, i);
    else if (mode === 'weekly') { if (i % 7 === 0) date = addDaysStr(base.date, i); }
    else if (mode === 'monthly') { if (i % 30 === 0) date = addDaysStr(base.date, i); }
    else if (mode === 'yearly') { if (i === 0) date = base.date; }
    else if (mode === 'custom') {
      const candidate = addDaysStr(base.date, i);
      if (customDays.has(parseDateStr(candidate).getDay())) date = candidate;
    }
    if (date) {
      const inst = JSON.parse(JSON.stringify(base));
      inst.id = uid();
      inst.date = date;
      inst.seriesId = seriesId;
      instances.push(inst);
    }
    if (mode === 'yearly' && i > 0) break;
  }
  return instances;
}

function saveEvent() {
  const title = document.getElementById('eventTitle').value.trim();
  const date = document.getElementById('eventDate').value;
  const start = document.getElementById('eventStart').value;
  const end = document.getElementById('eventEnd').value;
  const allDay = document.getElementById('eventAllDay').checked;
  if (!title || !date) { toast('Vui lòng nhập tên sự kiện và ngày!', 'error'); return; }
  if (!allDay && (!start || !end)) { toast('Vui lòng chọn giờ bắt đầu và kết thúc!', 'error'); return; }
  if (!allDay && timeToMinutes(end) <= timeToMinutes(start)) { toast('Giờ kết thúc phải sau giờ bắt đầu!', 'error'); return; }

  const data = {
    title: title, date: date, start: start, end: end, allDay: allDay,
    type: document.getElementById('eventType').value,
    color: selectedEventColor,
    location: document.getElementById('eventLocation').value.trim(),
    desc: document.getElementById('eventDesc').value.trim(),
    reminder: document.getElementById('eventReminder').value
  };

  const events = UniDB.getEvents();
  const id = document.getElementById('eventId').value;
  const recurrence = document.getElementById('eventRecurrence').value;

  if (id) {
    const e = events.find(x => x.id === id);
    if (e) Object.assign(e, data);
    UniDB.setEvents(events);
    toast('Đã cập nhật sự kiện!');
  } else if (recurrence !== 'none') {
    if (recurrence === 'custom' && selectedCustomDays.size === 0) {
      toast('Hãy chọn ít nhất một thứ trong tuần để lặp lại!', 'error');
      return;
    }
    const base = Object.assign({ id: uid() }, data);
    const instances = expandRecurrence(base, recurrence, selectedCustomDays);
    UniDB.setEvents(events.concat(instances));
    toast('Yay! Đã tạo ' + instances.length + ' sự kiện lặp lại.');
  } else {
    events.push(Object.assign({ id: uid() }, data));
    UniDB.setEvents(events);
    toast('Yay! Đã tạo sự kiện mới.');
  }
  hideModal('eventModal');
}

function deleteEvent(id) {
  if (!confirm('Xóa sự kiện này?')) return;
  UniDB.setEvents(UniDB.getEvents().filter(e => e.id !== id));
  hideModal('eventModal');
  hideModal('eventDetailModal');
  toast('Đã xóa sự kiện.');
}

function duplicateEvent(id) {
  const events = UniDB.getEvents();
  const e = events.find(x => x.id === id);
  if (!e) return;
  const copy = JSON.parse(JSON.stringify(e));
  copy.id = uid();
  copy.date = addDaysStr(e.date, 7);
  copy.title = e.title + ' (bản sao)';
  delete copy.seriesId;
  events.push(copy);
  UniDB.setEvents(events);
  hideModal('eventDetailModal');
  toast('Đã sao chép sự kiện (dời sang tuần sau).');
}

/* ---------- 10. CHI TIẾT SỰ KIỆN ---------- */
function showEventDetail(id) {
  const e = UniDB.getEvents().find(x => x.id === id);
  if (!e) return;
  detailEventId = id;
  const info = EVENT_TYPES[e.type] || EVENT_TYPES.study;
  const reminderNames = { none: 'Không nhắc', '5m': 'Trước 5 phút', '15m': 'Trước 15 phút', '30m': 'Trước 30 phút', '1h': 'Trước 1 giờ', '1d': 'Trước 1 ngày' };
  document.getElementById('eventDetailBody').innerHTML =
    '<div class="event-detail-hero" style="background:' + e.color + '">' +
      '<h4>' + info.icon + ' ' + escapeHtml(e.title) + '</h4>' +
      '<p>' + fmtDateFull(e.date) + (e.allDay ? ' • Cả ngày' : ' • ' + e.start + ' – ' + e.end) + '</p></div>' +
    '<div class="detail-row"><span class="dr-icon">🏷️</span><span class="dr-label">Loại</span><span class="dr-value">' + info.name + '</span></div>' +
    '<div class="detail-row"><span class="dr-icon">📍</span><span class="dr-label">Địa điểm</span><span class="dr-value">' + escapeHtml(e.location || '—') + '</span></div>' +
    '<div class="detail-row"><span class="dr-icon">🔔</span><span class="dr-label">Nhắc nhở</span><span class="dr-value">' + (reminderNames[e.reminder] || '—') + '</span></div>' +
    '<div class="detail-row"><span class="dr-icon">📝</span><span class="dr-label">Mô tả</span><span class="dr-value">' + escapeHtml(e.desc || '—') + '</span></div>';
  showModal('eventDetailModal');
}

/* ---------- 11. IMPORT / EXPORT EXCEL ---------- */
function handleExport() {
  if (!window.ExcelIO) { toast('Không tải được module Excel.', 'error'); return; }
  ExcelIO.exportEvents(UniDB.getEvents());
  ExcelIO.exportTasks(UniDB.getTasks());
}

function handleImportFile(file) {
  if (!window.ExcelIO) { toast('Không tải được module Excel.', 'error'); return; }
  ExcelIO.importEvents(file).then(result => {
    pendingImport = result;
    const { rows, errors } = result;
    const validCount = rows.filter(r => r.valid).length;
    const dupCount = rows.filter(r => r.duplicate).length;
    document.getElementById('importSummary').innerHTML =
      '<p style="font-size:14px;">Tìm thấy <b>' + rows.length + '</b> dòng — <b class="text-income">' + validCount + ' hợp lệ</b>' +
      (dupCount ? ', <b style="color:var(--warning)">' + dupCount + ' trùng lặp</b>' : '') +
      (errors.length ? ', <b class="text-expense">' + errors.length + ' lỗi</b>' : '') + '.</p>' +
      (errors.length ? '<p class="form-hint" style="color:var(--danger)">' + errors.slice(0, 3).join('<br>') + '</p>' : '');
    document.getElementById('importTable').innerHTML =
      '<thead><tr><th>Tên sự kiện</th><th>Ngày</th><th>Bắt đầu</th><th>Kết thúc</th><th>Địa điểm</th><th>Trạng thái</th></tr></thead><tbody>' +
      rows.slice(0, 50).map(r => {
        const cls = !r.valid ? 'row-error' : r.duplicate ? 'row-dup' : '';
        const status = !r.valid ? '❌ ' + escapeHtml(r.error || 'Lỗi') : r.duplicate ? '⚠️ Trùng lặp' : '✅ Hợp lệ';
        return '<tr class="' + cls + '"><td>' + escapeHtml(r.title || '') + '</td><td>' + fmtDateVi(r.date || '') + '</td>' +
          '<td>' + r.start + '</td><td>' + r.end + '</td><td>' + escapeHtml(r.location || '') + '</td><td>' + status + '</td></tr>';
      }).join('') + '</tbody>';
    showModal('importModal');
  }).catch(err => toast('Lỗi đọc file: ' + err.message, 'error'));
}

function confirmImport() {
  if (!pendingImport) return;
  const toImport = pendingImport.rows.filter(r => r.valid && !r.duplicate);
  if (!toImport.length) { toast('Không có dòng hợp lệ nào để import!', 'error'); return; }
  const events = UniDB.getEvents();
  toImport.forEach(r => events.push({
    id: uid(), title: r.title, date: r.date, start: r.start, end: r.end,
    allDay: r.allDay, type: r.type, color: r.color,
    location: r.location, desc: r.desc, reminder: '15m'
  }));
  UniDB.setEvents(events);
  pendingImport = null;
  hideModal('importModal');
  toast('Yay! Đã import ' + toImport.length + ' sự kiện thành công.');
}

/* ---------- 12. ĐIỀU HƯỚNG & PHÍM TẮT ---------- */
function navigate(direction) {
  const d = parseDateStr(calState.anchor);
  if (calState.view === 'day') d.setDate(d.getDate() + direction);
  else if (calState.view === 'week') d.setDate(d.getDate() + direction * 7);
  else if (calState.view === 'month') d.setMonth(d.getMonth() + direction);
  else d.setDate(d.getDate() + direction * 7);
  calState.anchor = toDateStr(d);
  calState.miniMonth = calState.anchor;
  renderCalendar();
}

function initKeyboardShortcuts() {
  document.addEventListener('keydown', e => {
    // Bỏ qua khi đang gõ trong ô nhập liệu
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable) return;
    if (document.querySelector('.modal-overlay.open')) return;
    const key = e.key.toLowerCase();
    if (key === 'n') openEventModal();
    else if (key === 't') { calState.anchor = todayStr(); calState.miniMonth = todayStr(); renderCalendar(); }
    else if (key === 'd') { calState.view = 'day'; renderCalendar(); }
    else if (key === 'w') { calState.view = 'week'; renderCalendar(); }
    else if (key === 'm') { calState.view = 'month'; renderCalendar(); }
  });
}

/* ---------- 13. KHỞI TẠO TRANG ---------- */
document.addEventListener('DOMContentLoaded', function () {
  calState.miniMonth = calState.anchor;
  renderCalendar();
  initKeyboardShortcuts();

  window.addEventListener('unispace:change', renderCalendar);

  // Toolbar
  document.getElementById('todayBtn').addEventListener('click', () => {
    calState.anchor = todayStr(); calState.miniMonth = todayStr(); renderCalendar();
  });
  document.getElementById('prevBtn').addEventListener('click', () => navigate(-1));
  document.getElementById('nextBtn').addEventListener('click', () => navigate(1));
  document.querySelectorAll('#viewSwitch button').forEach(b => b.addEventListener('click', () => {
    calState.view = b.dataset.view;
    renderCalendar();
  }));
  document.getElementById('calSearch').addEventListener('input', e => {
    calState.search = e.target.value.trim();
    renderCalendar();
  });

  // Mini calendar
  document.getElementById('miniPrev').addEventListener('click', () => {
    const d = parseDateStr(calState.miniMonth || calState.anchor);
    d.setMonth(d.getMonth() - 1);
    calState.miniMonth = toDateStr(d);
    renderMiniCalendar();
  });
  document.getElementById('miniNext').addEventListener('click', () => {
    const d = parseDateStr(calState.miniMonth || calState.anchor);
    d.setMonth(d.getMonth() + 1);
    calState.miniMonth = toDateStr(d);
    renderMiniCalendar();
  });

  // Tạo sự kiện
  document.getElementById('createBtn').addEventListener('click', () => openEventModal());
  document.getElementById('eventSaveBtn').addEventListener('click', saveEvent);
  document.getElementById('eventForm').addEventListener('submit', e => { e.preventDefault(); saveEvent(); });
  document.getElementById('eventDeleteBtn').addEventListener('click', () => {
    if (document.getElementById('eventId').value) deleteEvent(document.getElementById('eventId').value);
  });
  document.getElementById('eventRecurrence').addEventListener('change', e => {
    const val = e.target.value;
    document.getElementById('customDaysBox').style.display = val === 'custom' ? 'block' : 'none';
    document.getElementById('recurrenceHint').style.display = val !== 'none' ? 'block' : 'none';
  });
  document.querySelectorAll('#customDays button').forEach(btn => btn.addEventListener('click', () => {
    const day = Number(btn.dataset.day);
    if (selectedCustomDays.has(day)) selectedCustomDays.delete(day);
    else selectedCustomDays.add(day);
    btn.classList.toggle('selected');
  }));

  // Chi tiết sự kiện
  document.getElementById('eventEditBtn').addEventListener('click', () => {
    hideModal('eventDetailModal');
    if (detailEventId) openEventModal(detailEventId);
  });
  document.getElementById('eventCopyBtn').addEventListener('click', () => {
    if (detailEventId) duplicateEvent(detailEventId);
  });
  document.getElementById('eventDetailDeleteBtn').addEventListener('click', () => {
    if (detailEventId) deleteEvent(detailEventId);
  });

  // Task Manager
  document.getElementById('addTaskBtn').addEventListener('click', () => openTaskModal());
  document.getElementById('taskSaveBtn').addEventListener('click', saveTask);
  document.getElementById('taskForm').addEventListener('submit', e => { e.preventDefault(); saveTask(); });

  // Excel
  document.getElementById('exportBtn').addEventListener('click', handleExport);
  document.getElementById('importBtn').addEventListener('click', () => document.getElementById('importFile').click());
  document.getElementById('importFile').addEventListener('change', e => {
    if (e.target.files[0]) handleImportFile(e.target.files[0]);
    e.target.value = '';
  });
  document.getElementById('importConfirmBtn').addEventListener('click', confirmImport);
});
