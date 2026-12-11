'use strict';

const ExcelIO = (function () {

  /* ---------- 1. KIỂM TRA THƯ VIỆN ---------- */
  function checkLib() {
    if (!window.XLSX) {
      toast('Không tải được thư viện Excel (SheetJS). Cần kết nối mạng để dùng tính năng này.', 'error');
      return false;
    }
    return true;
  }

  /* ---------- 2. XUẤT FILE EXCEL ---------- */
  function downloadWorkbook(wb, filename) {
    XLSX.writeFile(wb, filename);
    toast('Yay! Đã xuất file ' + filename + ' thành công.');
  }

  /** Xuất toàn bộ giao dịch ra Excel */
  function exportTransactions(transactions, categories) {
    if (!checkLib()) return;
    const rows = transactions.map(t => {
      const cat = categories.find(c => c.id === t.categoryId);
      return {
        'Tên giao dịch': t.name,
        'Số tiền': Number(t.amount),
        'Loại': t.type === 'income' ? 'Thu' : 'Chi',
        'Ngày': t.date,
        'Danh mục': cat ? cat.name : '',
        'Ví / Tài khoản': t.wallet || '',
        'Ghi chú': t.note || '',
        'Tags': (t.tags || []).join(', ')
      };
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [{ wch: 24 }, { wch: 14 }, { wch: 8 }, { wch: 12 }, { wch: 16 }, { wch: 16 }, { wch: 24 }, { wch: 18 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Giao dịch');
    downloadWorkbook(wb, 'unispace_giao_dich_' + todayStr() + '.xlsx');
  }

  /** Xuất lịch trình ra Excel */
  function exportEvents(events) {
    if (!checkLib()) return;
    const typeNames = { study: 'Lịch học', homework: 'Bài tập', deadline: 'Deadline', exam: 'Thi cử', work: 'Làm thêm', personal: 'Cá nhân', fun: 'Giải trí', group: 'Sự kiện nhóm' };
    const rows = events.map(e => ({
      'Tên sự kiện': e.title,
      'Ngày': e.date,
      'Bắt đầu': e.allDay ? '' : e.start,
      'Kết thúc': e.allDay ? '' : e.end,
      'Cả ngày': e.allDay ? 'Có' : 'Không',
      'Loại': typeNames[e.type] || e.type,
      'Địa điểm': e.location || '',
      'Mô tả': e.desc || '',
      'Màu': e.color || ''
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [{ wch: 26 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 9 }, { wch: 14 }, { wch: 18 }, { wch: 26 }, { wch: 10 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Lịch trình');
    downloadWorkbook(wb, 'unispace_lich_trinh_' + todayStr() + '.xlsx');
  }

  /** Xuất danh sách công việc / deadline ra Excel */
  function exportTasks(tasks) {
    if (!checkLib()) return;
    const prioNames = { low: 'Thấp', medium: 'Trung bình', high: 'Cao' };
    const rows = tasks.map(t => ({
      'Công việc': t.title,
      'Deadline': t.deadline,
      'Ưu tiên': prioNames[t.priority] || t.priority,
      'Môn học': t.subject || '',
      'Trạng thái': t.done ? 'Đã xong' : 'Chưa xong'
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [{ wch: 34 }, { wch: 12 }, { wch: 12 }, { wch: 16 }, { wch: 12 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Công việc');
    downloadWorkbook(wb, 'unispace_cong_viec_' + todayStr() + '.xlsx');
  }

  /* ---------- 3. ĐỌC & KIỂM TRA FILE IMPORT ---------- */

  /** Đọc file Excel thành mảng object (dòng đầu là tiêu đề cột) */
  function readSheet(file) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onload = function (e) {
        try {
          const wb = XLSX.read(e.target.result, { type: 'array' });
          const ws = wb.Sheets[wb.SheetNames[0]];
          const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
          resolve(rows);
        } catch (err) { reject(err); }
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  }

  /** Chuẩn hóa tên cột: bỏ dấu, viết thường để so khớp linh hoạt */
  function normalizeKey(key) {
    return String(key).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  }

  /** Lấy giá trị của một cột theo nhiều tên khả thi */
  function pick(row, candidates) {
    const keys = Object.keys(row);
    for (const cand of candidates) {
      const found = keys.find(k => normalizeKey(k) === normalizeKey(cand));
      if (found !== undefined) return row[found];
    }
    return '';
  }

  /** Phân tích chuỗi ngày từ Excel: hỗ trợ 'dd/mm/yyyy', 'yyyy-mm-dd', số serial */
  function parseExcelDate(value) {
    if (value === '' || value == null) return '';
    if (typeof value === 'number') {
      // Số serial ngày của Excel (từ 1/1/1900)
      const d = XLSX.SSF ? XLSX.SSF.parse_date_code(value) : null;
      if (d) return d.y + '-' + String(d.m).padStart(2, '0') + '-' + String(d.d).padStart(2, '0');
      return '';
    }
    const str = String(value).trim();
    let m = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0');
    m = str.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);
    if (m) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
    return '';
  }

  /** Kiểm tra trùng: cùng tên + số tiền + ngày + loại */
  function isDuplicate(tx, existing) {
    return existing.some(e =>
      e.name.toLowerCase() === tx.name.toLowerCase() &&
      Number(e.amount) === Number(tx.amount) &&
      e.date === tx.date && e.type === tx.type);
  }

  /**
   * Nhập giao dịch từ file Excel.
   * Trả về { rows: [...], errors: [...] } để hiển thị bước xem trước.
   * Cột bắt buộc: Tên giao dịch, Số tiền, Loại (Thu/Chi), Ngày.
   */
  function importTransactions(file) {
    if (!checkLib()) return Promise.reject(new Error('Thiếu thư viện Excel'));
    return readSheet(file).then(rawRows => {
      const categories = UniDB.getCategories();
      const existing = UniDB.getTransactions();
      const errors = [];
      const rows = rawRows.map((row, idx) => {
        const name = String(pick(row, ['Tên giao dịch', 'Tên', 'Name', 'Mô tả'])).trim();
        const amountRaw = pick(row, ['Số tiền', 'Amount', 'Giá trị']);
        const amount = Number(String(amountRaw).replace(/[^\d.-]/g, ''));
        const typeRaw = String(pick(row, ['Loại', 'Type'])).toLowerCase();
        const type = (typeRaw.includes('thu') || typeRaw === 'income') ? 'income' : 'expense';
        const date = parseExcelDate(pick(row, ['Ngày', 'Date', 'Thời gian']));
        const catName = String(pick(row, ['Danh mục', 'Category'])).trim();
        const wallet = String(pick(row, ['Ví / Tài khoản', 'Ví', 'Wallet', 'Tài khoản'])).trim();
        const note = String(pick(row, ['Ghi chú', 'Note'])).trim();
        const tagsRaw = String(pick(row, ['Tags', 'Tag'])).trim();

        // Tìm danh mục theo tên, không có thì dùng "Khác"
        let category = categories.find(c => c.name.toLowerCase() === catName.toLowerCase() && c.type === type);
        if (!category) category = categories.find(c => c.name === 'Khác' && c.type === type);

        const result = {
          name: name, amount: amount, type: type, date: date,
          categoryId: category ? category.id : '',
          categoryName: category ? category.name : catName,
          wallet: wallet, note: note,
          tags: tagsRaw ? tagsRaw.split(',').map(s => s.trim()).filter(Boolean) : [],
          valid: true, duplicate: false, error: ''
        };

        if (!name) { result.valid = false; result.error = 'Thiếu tên giao dịch'; }
        else if (!amount || amount <= 0) { result.valid = false; result.error = 'Số tiền không hợp lệ'; }
        else if (!date) { result.valid = false; result.error = 'Ngày không hợp lệ (dùng dd/mm/yyyy)'; }
        else if (isDuplicate(result, existing)) { result.duplicate = true; }

        if (!result.valid) errors.push('Dòng ' + (idx + 2) + ': ' + result.error);
        return result;
      });
      return { rows: rows, errors: errors };
    });
  }

  /**
   * Nhập lịch trình từ file Excel.
   * Cột bắt buộc: Tên sự kiện, Ngày. Bắt đầu/Kết thúc dạng HH:MM.
   */
  function importEvents(file) {
    if (!checkLib()) return Promise.reject(new Error('Thiếu thư viện Excel'));
    return readSheet(file).then(rawRows => {
      const existing = UniDB.getEvents();
      const errors = [];
      const typeMap = { 'lịch học': 'study', 'bài tập': 'homework', 'deadline': 'deadline', 'thi cử': 'exam', 'làm thêm': 'work', 'cá nhân': 'personal', 'giải trí': 'fun', 'sự kiện nhóm': 'group' };
      const rows = rawRows.map((row, idx) => {
        const title = String(pick(row, ['Tên sự kiện', 'Tên', 'Title', 'Sự kiện'])).trim();
        const date = parseExcelDate(pick(row, ['Ngày', 'Date']));
        const start = String(pick(row, ['Bắt đầu', 'Start', 'Từ'])).trim();
        const end = String(pick(row, ['Kết thúc', 'End', 'Đến'])).trim();
        const allDayRaw = String(pick(row, ['Cả ngày', 'All day'])).toLowerCase();
        const typeRaw = String(pick(row, ['Loại', 'Type'])).toLowerCase();
        const location = String(pick(row, ['Địa điểm', 'Location'])).trim();
        const desc = String(pick(row, ['Mô tả', 'Description'])).trim();
        const color = String(pick(row, ['Màu', 'Color'])).trim();

        const result = {
          title: title, date: date,
          start: /^\d{1,2}:\d{2}$/.test(start) ? start.padStart(5, '0') : '08:00',
          end: /^\d{1,2}:\d{2}$/.test(end) ? end.padStart(5, '0') : '09:00',
          allDay: allDayRaw === 'có' || allDayRaw === 'yes' || allDayRaw === 'true',
          type: typeMap[typeRaw] || 'study',
          location: location, desc: desc,
          color: color.startsWith('#') ? color : '#5F6FDB',
          valid: true, duplicate: false, error: ''
        };
        if (!title) { result.valid = false; result.error = 'Thiếu tên sự kiện'; }
        else if (!date) { result.valid = false; result.error = 'Ngày không hợp lệ'; }
        else if (existing.some(e => e.title.toLowerCase() === title.toLowerCase() && e.date === date && e.start === result.start)) {
          result.duplicate = true;
        }
        if (!result.valid) errors.push('Dòng ' + (idx + 2) + ': ' + result.error);
        return result;
      });
      return { rows: rows, errors: errors };
    });
  }

  return {
    exportTransactions: exportTransactions,
    exportEvents: exportEvents,
    exportTasks: exportTasks,
    importTransactions: importTransactions,
    importEvents: importEvents
  };
})();
