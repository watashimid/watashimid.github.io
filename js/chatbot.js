'use strict';

const UniBot = (function () {

  /* ---------- 1. XÂY DỰNG GIAO DIỆN CHATBOX ---------- */
  let panel = null, messagesBox = null, inputEl = null;
  let pendingData = null; // Dữ liệu đang chờ xác nhận

  function buildChatUI() {
    if (document.querySelector('.chat-panel')) return;

    // Nút nổi mở chatbox
    const fab = document.createElement('button');
    fab.className = 'chat-fab';
    fab.id = 'chatFab';
    fab.title = 'Mở UniBot';
    fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg><span class="fab-dot"></span>';
    document.body.appendChild(fab);

    // Panel chat
    panel = document.createElement('div');
    panel.className = 'chat-panel';
    panel.id = 'chatPanel';
    panel.innerHTML =
      '<div class="chat-header">' +
        '<span class="chat-bot-avatar">🤖</span>' +
        '<div><h4>UniBot</h4><p>Trợ lý nhập liệu nhanh của bạn</p></div>' +
        '<button class="chat-close" id="chatClose" aria-label="Đóng"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>' +
      '</div>' +
      '<div class="chat-messages" id="chatMessages"></div>' +
      '<div class="chat-quick" id="chatQuick">' +
        '<button data-cmd="/expense">💸 Nhập chi tiêu</button>' +
        '<button data-cmd="/schedule">📅 Tạo lịch</button>' +
        '<button data-cmd="/balance">💰 Số dư</button>' +
        '<button data-cmd="/today">🕐 Lịch hôm nay</button>' +
        '<button data-cmd="/help">❓ Hướng dẫn</button>' +
      '</div>' +
      '<form class="chat-input-bar" id="chatForm">' +
        '<input class="input" id="chatInput" placeholder="Nhập tin nhắn... (VD: Ăn trưa 35k #ăn uống)" autocomplete="off">' +
        '<button class="btn btn-primary" type="submit" style="padding:11px 16px">Gửi</button>' +
      '</form>';
    document.body.appendChild(panel);
    messagesBox = panel.querySelector('#chatMessages');
    inputEl = panel.querySelector('#chatInput');

    fab.addEventListener('click', toggle);
    panel.querySelector('#chatClose').addEventListener('click', toggle);
    panel.querySelector('#chatForm').addEventListener('submit', e => {
      e.preventDefault();
      const text = inputEl.value.trim();
      if (!text) return;
      inputEl.value = '';
      handleUserMessage(text);
    });
    panel.querySelectorAll('#chatQuick button').forEach(b => b.addEventListener('click', () => handleUserMessage(b.dataset.cmd)));

    // Lời chào đầu tiên
    botSay('Xin chào! 👋 Mình là UniBot. Bạn có thể nhắn cho mình kiểu:\n' +
      '• "Ăn trưa 35k #ăn uống" — để ghi chi tiêu\n' +
      '• "Môn A = thứ 3/17h00-18h00, thứ 4/13h00-16h00" — để tạo lịch học\n' +
      '• Gõ /help để xem tất cả lệnh nhé!');
  }

  function toggle() {
    panel.classList.toggle('open');
    if (panel.classList.contains('open')) inputEl.focus();
  }

  /* ---------- 2. HIỂN THỊ TIN NHẮN ---------- */
  function scrollChat() { messagesBox.scrollTop = messagesBox.scrollHeight; }

  function userSay(text) {
    const div = document.createElement('div');
    div.className = 'chat-msg user';
    div.textContent = text;
    messagesBox.appendChild(div);
    scrollChat();
  }

  function botSay(text) {
    const div = document.createElement('div');
    div.className = 'chat-msg bot';
    div.textContent = text;
    messagesBox.appendChild(div);
    scrollChat();
  }

  /** Hiển thị thẻ xem trước dữ liệu phân tích được (chỉnh sửa được) */
  function botPreview(html, onConfirm) {
    const div = document.createElement('div');
    div.className = 'chat-msg bot';
    div.innerHTML = html;
    messagesBox.appendChild(div);
    scrollChat();

    const confirmBtn = div.querySelector('[data-confirm]');
    const cancelBtn = div.querySelector('[data-cancel]');
    confirmBtn.addEventListener('click', () => {
      onConfirm(div);
      confirmBtn.disabled = true; cancelBtn.disabled = true;
      confirmBtn.textContent = '✓ Đã lưu';
    });
    cancelBtn.addEventListener('click', () => {
      div.remove();
      botSay('Đã hủy. Bạn có thể nhập lại khi khác nhé!');
    });
  }

  /* ---------- 3. BỘ PHÂN TÍCH SỐ TIỀN ---------- */
  /**
   * Phân tích số tiền: "35k" -> 35000, "2tr" -> 2000000,
   * "120nghìn" -> 120000, "1.5tr" -> 1500000, "35000" -> 35000
   */
  function parseAmount(str) {
    if (!str) return null;
    const m = String(str).trim().toLowerCase().replace(/\s+/g, '')
      .match(/^(\d+(?:[.,]\d+)?)(k|nghìn|tr|triệu|m)?$/);
    if (!m) return null;
    let value = parseFloat(m[1].replace(',', '.'));
    const unit = m[2] || '';
    if (unit === 'k' || unit === 'nghìn') value *= 1000;
    else if (unit === 'tr' || unit === 'triệu' || unit === 'm') value *= 1000000;
    return Math.round(value);
  }

  /** Bỏ dấu tiếng Việt để so khớp tên danh mục linh hoạt */
  function stripDiacritics(str) {
    return String(str).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  /* ---------- 4. PHÂN TÍCH GIAO DỊCH ---------- */
  const INCOME_KEYWORDS = ['lương', 'học bổng', 'tiền gia đình', 'làm thêm', 'thưởng', 'thu nhập', 'nhận', 'bán', 'hoàn tiền'];

  function findCategoryByName(name) {
    const target = stripDiacritics(name).trim();
    return UniDB.getCategories().find(c => stripDiacritics(c.name) === target) || null;
  }

  /**
   * Phân tích giao dịch từ văn bản.
   * Hỗ trợ: "Tên,10k,#danh mục" hoặc "Tên 35k #danh mục" hoặc "Tên,2tr,#thu nhập"
   */
  function parseTransaction(text) {
    let body = text.trim();
    // Trích xuất tag danh mục #...
    let categoryName = '';
    const tagMatch = body.match(/#([\p{L}\p{N}\s]+)/u);
    if (tagMatch) {
      categoryName = tagMatch[1].trim();
      body = body.replace(tagMatch[0], '').trim();
    }
    // Tách theo dấu phẩy nếu có
    const parts = body.split(',').map(s => s.trim()).filter(Boolean);
    let name = '', amount = null;

    if (parts.length >= 2) {
      name = parts[0];
      amount = parseAmount(parts[1]);
      if (parts.length >= 3 && !categoryName) categoryName = parts[2].replace(/^#/, '').trim();
    } else {
      // Tìm số tiền ở cuối chuỗi: "Ăn trưa 35k"
      const m = body.match(/^(.+?)\s+(\d+(?:[.,]\d+)?\s*(?:k|nghìn|tr|triệu|m)?)$/i);
      if (m) { name = m[1].trim(); amount = parseAmount(m[2]); }
      else { name = body; }
    }

    if (!name || amount === null || amount <= 0) return null;

    // Suy luận loại thu/chi
    const category = categoryName ? findCategoryByName(categoryName) : null;
    let type = 'expense';
    if (category && category.type === 'income') type = 'income';
    else if (INCOME_KEYWORDS.some(k => stripDiacritics(name).includes(stripDiacritics(k)))) type = 'income';

    // Nếu chưa có danh mục, chọn "Khác" theo loại
    let finalCategory = category;
    if (!finalCategory) {
      finalCategory = UniDB.getCategories().find(c => c.name === 'Khác' && c.type === type);
    }
    return { name: name, amount: amount, type: type, category: finalCategory, categoryName: categoryName, date: todayStr() };
  }

  /* ---------- 5. PHÂN TÍCH LỊCH TRÌNH ---------- */
  const WEEKDAY_MAP = { 'thứ 2': 1, 'thu 2': 1, 'thứ 3': 2, 'thu 3': 2, 'thứ 4': 3, 'thu 4': 3, 'thứ 5': 4, 'thu 5': 4, 'thứ 6': 5, 'thu 6': 5, 'thứ 7': 6, 'thu 7': 6, 'chủ nhật': 0, 'chu nhat': 0, 'cn': 0 };

  /** Trích xuất tất cả thứ trong tuần xuất hiện trong văn bản */
  function extractWeekdays(text) {
    const lower = stripDiacritics(text).replace(/thu /g, 'thu ');
    const found = new Set();
    Object.keys(WEEKDAY_MAP).forEach(key => {
      const keyStripped = stripDiacritics(key);
      // Tìm "thu 2"..."thu 7" hoặc "chu nhat" hoặc "cn"
      const regex = new RegExp('\\b' + keyStripped.replace(/ /g, '\\s+') + '\\b');
      if (regex.test(lower)) found.add(WEEKDAY_MAP[key]);
    });
    return Array.from(found);
  }

  /** Trích xuất khoảng thời gian: "14:00-16:00" hoặc "17h00-18h00" hoặc "23:59" */
  function extractTimeRange(text) {
    const m = text.match(/(\d{1,2})[:h](\d{2})\s*[-–]\s*(\d{1,2})[:h](\d{2})/i);
    if (m) {
      return {
        start: m[1].padStart(2, '0') + ':' + m[2],
        end: m[3].padStart(2, '0') + ':' + m[4]
      };
    }
    const single = text.match(/(\d{1,2})[:h](\d{2})/i);
    if (single) {
      const start = single[1].padStart(2, '0') + ':' + single[2];
      let mins = parseInt(single[1]) * 60 + parseInt(single[2]) + 60;
      if (mins > 23 * 60 + 59) mins = 23 * 60 + 59; // Không vượt quá 23:59
      return { start: start, end: String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0') };
    }
    return null;
  }

  /** Ngày tiếp theo của một thứ trong tuần (kể cả hôm nay nếu trùng) */
  function nextWeekday(weekday) {
    const today = new Date();
    let diff = (weekday - today.getDay() + 7) % 7;
    return addDaysStr(todayStr(), diff);
  }

  /**
   * Phân tích lịch trình từ văn bản. Trả về mảng sự kiện.
   * Hỗ trợ:
   *  - "Môn A = thứ 3/17h00-18h00, thứ 4/13h00-16h00"
   *  - "Họp nhóm, thứ 5, 14:00-16:00"
   *  - "Nộp báo cáo, 10/12/2026, 23:59"
   *  - "Đi khám, ngày mai, 9:00-10:00"
   *  - "Ôn thi môn A, thứ 2 và thứ 4, 19:00-21:00"
   */
  function parseSchedule(text) {
    const raw = text.trim();
    const events = [];

    // Mẫu 1: có dấu "=" -> "Tên = thứ 3/17h00-18h00, thứ 4/13h00-16h00"
    if (raw.includes('=')) {
      const [titlePart, rest] = raw.split('=').map(s => s.trim());
      const title = titlePart.replace(/,$/, '').trim();
      if (!title || !rest) return null;
      const segments = rest.split(',').map(s => s.trim()).filter(Boolean);
      segments.forEach(seg => {
        const weekdays = extractWeekdays(seg);
        const time = extractTimeRange(seg);
        if (!weekdays.length || !time) return;
        weekdays.forEach(wd => {
          events.push({ title: title, date: nextWeekday(wd), start: time.start, end: time.end, recurring: true, weekday: wd });
        });
      });
      return events.length ? events : null;
    }

    // Mẫu 2: "Tên, ..., ..." tách bằng dấu phẩy
    const parts = raw.split(',').map(s => s.trim()).filter(Boolean);
    if (parts.length < 2) return null;
    const title = parts[0];
    const restText = parts.slice(1).join(', ');
    const time = extractTimeRange(restText);
    const weekdays = extractWeekdays(restText);

    // Ngày cụ thể dd/mm/yyyy
    const dateMatch = restText.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);
    if (dateMatch) {
      const date = dateMatch[3] + '-' + dateMatch[2].padStart(2, '0') + '-' + dateMatch[1].padStart(2, '0');
      events.push({
        title: title, date: date,
        start: time ? time.start : '23:59', end: time ? time.end : '23:59',
        recurring: false
      });
      return events;
    }

    // Ngày mai / hôm nay
    const lower = stripDiacritics(restText);
    if (lower.includes('ngay mai')) {
      events.push({ title: title, date: addDaysStr(todayStr(), 1), start: time ? time.start : '09:00', end: time ? time.end : '10:00', recurring: false });
      return events;
    }
    if (lower.includes('hom nay')) {
      events.push({ title: title, date: todayStr(), start: time ? time.start : '09:00', end: time ? time.end : '10:00', recurring: false });
      return events;
    }

    // Thứ trong tuần (có thể nhiều thứ: "thứ 2 và thứ 4")
    if (weekdays.length && time) {
      weekdays.forEach(wd => {
        events.push({ title: title, date: nextWeekday(wd), start: time.start, end: time.end, recurring: true, weekday: wd });
      });
      return events;
    }

    return null;
  }

  /* ---------- 6. XỬ LÝ TIN NHẮN ---------- */
  function handleUserMessage(text) {
    userSay(text);
    const lower = text.trim().toLowerCase();

    // Lệnh nhanh
    if (lower.startsWith('/')) { handleCommand(lower); return; }

    // Thử phân tích lịch trình trước (có dấu "=" hoặc có khoảng giờ)
    const hasTimePattern = /\d{1,2}[:h]\d{2}/.test(text);
    if (text.includes('=') || hasTimePattern) {
      const events = parseSchedule(text);
      if (events) { showSchedulePreview(events); return; }
    }

    // Thử phân tích giao dịch
    const tx = parseTransaction(text);
    if (tx) { showTxPreview(tx); return; }

    botSay('Hmm, mình chưa hiểu cú pháp này. 🤔\n' +
      'Thử: "Ăn trưa 35k #ăn uống" hoặc "Môn A = thứ 3/17h00-18h00".\n' +
      'Gõ /help để xem hướng dẫn đầy đủ nhé!');
  }

  function handleCommand(cmd) {
    if (cmd === '/help') {
      botSay('📖 Hướng dẫn UniBot:\n\n' +
        '💸 Nhập giao dịch:\n' +
        '• "Ăn trưa 35k #ăn uống"\n' +
        '• "Đi chơi,10k,#sinh hoạt phí"\n' +
        '• "Lương làm thêm,2tr,#thu nhập"\n' +
        '• "Mua sách,120k,#học tập"\n' +
        'Quy ước: k = 1.000đ, tr = 1.000.000đ\n\n' +
        '📅 Nhập lịch trình:\n' +
        '• "Môn A = thứ 3/17h00-18h00, thứ 4/13h00-16h00"\n' +
        '• "Họp nhóm, thứ 5, 14:00-16:00"\n' +
        '• "Nộp báo cáo, 10/12/2026, 23:59"\n' +
        '• "Đi khám, ngày mai, 9:00-10:00"\n\n' +
        '⚡ Lệnh nhanh: /expense /schedule /today /balance /upcoming');
    } else if (cmd === '/expense') {
      botSay('💸 Nhập giao dịch: hãy nhắn kiểu "Ăn trưa 35k #ăn uống" hoặc "Đi chơi,10k,#sinh hoạt phí". Mình sẽ phân tích và cho bạn kiểm tra trước khi lưu.');
    } else if (cmd === '/schedule') {
      botSay('📅 Tạo lịch: hãy nhắn kiểu "Môn A = thứ 3/17h00-18h00, thứ 4/13h00-16h00" hoặc "Họp nhóm, thứ 5, 14:00-16:00".');
    } else if (cmd === '/balance') {
      botSay('💰 Số dư hiện tại của bạn là: ' + fmtMoney(getBalance()) + '\n' +
        'Tháng này: thu ' + fmtMoney(getMonthStats(monthStrOf(todayStr())).income) + ', chi ' + fmtMoney(getMonthStats(monthStrOf(todayStr())).expense) + '.');
    } else if (cmd === '/today') {
      const today = todayStr();
      const evs = UniDB.getEvents().filter(e => e.date === today).sort((a, b) => a.start.localeCompare(b.start));
      if (!evs.length) botSay('🕐 Hôm nay bạn không có lịch nào. Tận hưởng ngày nghỉ nhé! 🌤️');
      else botSay('🕐 Lịch hôm nay (' + fmtDateVi(today) + '):\n' +
        evs.map(e => '• ' + (e.allDay ? 'Cả ngày' : e.start + ' – ' + e.end) + ': ' + e.title).join('\n'));
    } else if (cmd === '/upcoming') {
      const today = todayStr();
      const evs = UniDB.getEvents().filter(e => e.date >= today).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).slice(0, 5);
      if (!evs.length) botSay('🔜 Chưa có sự kiện sắp tới nào.');
      else botSay('🔜 5 sự kiện sắp tới:\n' +
        evs.map(e => '• ' + fmtDateVi(e.date) + ' ' + (e.allDay ? '' : e.start) + ': ' + e.title).join('\n'));
    } else {
      botSay('Lệnh "' + cmd + '" chưa được hỗ trợ. Gõ /help để xem các lệnh nhé!');
    }
  }

  /* ---------- 7. THẺ XEM TRƯỚC GIAO DỊCH ---------- */
  function showTxPreview(tx) {
    const cats = UniDB.getCategories().filter(c => c.type === tx.type);
    const catOptions = cats.map(c =>
      '<option value="' + c.id + '"' + (tx.category && c.id === tx.category.id ? ' selected' : '') + '>' + c.icon + ' ' + escapeHtml(c.name) + '</option>').join('');
    const html =
      '<div class="chat-preview"><h5>🔍 UniBot đã phân tích được:</h5>' +
      '<div class="pv-row"><span>Loại</span><span>' + (tx.type === 'income' ? '💰 Thu nhập' : '💸 Chi tiêu') + '</span></div>' +
      '<div class="pv-row"><span>Tên</span><span><input class="input pv-input" data-field="name" value="' + escapeHtml(tx.name) + '" style="width:170px;padding:5px 9px;font-size:13px"></span></div>' +
      '<div class="pv-row"><span>Số tiền</span><span><input class="input pv-input" data-field="amount" type="number" value="' + tx.amount + '" style="width:170px;padding:5px 9px;font-size:13px"></span></div>' +
      '<div class="pv-row"><span>Danh mục</span><span><select class="select pv-input" data-field="category" style="width:170px;padding:5px 9px;font-size:13px">' + catOptions + '</select></span></div>' +
      '<div class="pv-row"><span>Ngày</span><span><input class="input pv-input" data-field="date" type="date" value="' + tx.date + '" style="width:170px;padding:5px 9px;font-size:13px"></span></div>' +
      '<div class="chat-actions"><button class="btn btn-primary btn-sm" data-confirm>✓ Xác nhận lưu</button>' +
      '<button class="btn btn-ghost btn-sm" data-cancel>Hủy</button></div></div>' +
      '<p style="font-size:12px;color:var(--text-soft);margin-top:8px;">Bạn có thể chỉnh sửa các thông tin trên trước khi xác nhận.</p>';

    botPreview(html, function (container) {
      const name = container.querySelector('[data-field="name"]').value.trim();
      const amount = Number(container.querySelector('[data-field="amount"]').value);
      const categoryId = container.querySelector('[data-field="category"]').value;
      const date = container.querySelector('[data-field="date"]').value;
      if (!name || !amount || !date) { toast('Thông tin chưa đầy đủ, vui lòng kiểm tra lại!', 'error'); return; }
      const txs = UniDB.getTransactions();
      txs.push({
        id: uid(), name: name, amount: amount, type: tx.type, date: date,
        categoryId: categoryId, wallet: UniDB.getDefaultWallet(), note: 'Nhập qua UniBot', tags: []
      });
      UniDB.setTransactions(txs);
      botSay('Yay! Đã lưu giao dịch "' + name + '" ' + fmtMoney(amount) + '. Dashboard đã được cập nhật! 🎉');
    });
  }

  /* ---------- 8. THẺ XEM TRƯỚC LỊCH TRÌNH ---------- */
  function showSchedulePreview(events) {
    const rows = events.map((e, i) =>
      '<div class="pv-row" style="align-items:center">' +
      '<span style="flex:1">' + escapeHtml(e.title) + (e.recurring ? ' 🔁' : '') + '</span>' +
      '<span style="display:flex;gap:5px;align-items:center">' +
      '<input class="input pv-input" data-ev="' + i + '" data-field="date" type="date" value="' + e.date + '" style="width:128px;padding:4px 7px;font-size:12px">' +
      '<input class="input pv-input" data-ev="' + i + '" data-field="start" type="time" value="' + e.start + '" style="width:88px;padding:4px 7px;font-size:12px">' +
      '<input class="input pv-input" data-ev="' + i + '" data-field="end" type="time" value="' + e.end + '" style="width:88px;padding:4px 7px;font-size:12px">' +
      '</span></div>').join('');

    const html =
      '<div class="chat-preview"><h5>🔍 UniBot đã phân tích được ' + events.length + ' sự kiện:</h5>' + rows +
      '<p style="font-size:12px;color:var(--text-soft);margin-top:6px;">🔁 = sự kiện lặp hằng tuần (tạo sẵn 12 tuần). Bạn có thể chỉnh ngày/giờ trước khi lưu.</p>' +
      '<div class="chat-actions"><button class="btn btn-primary btn-sm" data-confirm>✓ Xác nhận lưu</button>' +
      '<button class="btn btn-ghost btn-sm" data-cancel>Hủy</button></div></div>';

    botPreview(html, function (container) {
      const evs = UniDB.getEvents();
      const toSave = [];
      events.forEach((e, i) => {
        const date = container.querySelector('[data-ev="' + i + '"][data-field="date"]').value;
        const start = container.querySelector('[data-ev="' + i + '"][data-field="start"]').value;
        const end = container.querySelector('[data-ev="' + i + '"][data-field="end"]').value;
        if (!date || !start || !end) return;
        if (e.recurring) {
          // Sự kiện lặp: sinh các buổi cho 12 tuần tới
          const seriesId = uid();
          for (let w = 0; w < 12; w++) {
            toSave.push({
              id: uid(), title: e.title, date: addDaysStr(date, w * 7),
              start: start, end: end, allDay: false, type: 'study',
              color: '#5F6FDB', location: '', desc: 'Tạo qua UniBot', reminder: '15m', seriesId: seriesId
            });
          }
        } else {
          toSave.push({
            id: uid(), title: e.title, date: date, start: start, end: end,
            allDay: false, type: 'study', color: '#5F6FDB',
            location: '', desc: 'Tạo qua UniBot', reminder: '15m'
          });
        }
      });
      if (!toSave.length) { toast('Không có sự kiện hợp lệ nào để lưu!', 'error'); return; }
      UniDB.setEvents(evs.concat(toSave));
      botSay('Yay! Đã lưu ' + toSave.length + ' sự kiện vào lịch. Xem trong Smart Schedule nhé! 📅');
    });
  }

  /* ---------- 9. KHỞI TẠO ---------- */
  document.addEventListener('DOMContentLoaded', buildChatUI);

  return { toggle: toggle };
})();

// Cho phép các trang khác gọi UniBot.toggle()
window.UniBot = UniBot;
