'use strict';

/* ---------- 1. DANH SÁCH 6 THEME ---------- */
const THEMES = [
  { id: 'light',   name: 'Light Mode',          desc: 'Clean & Minimal — sáng, gọn, dễ đọc',        color: '#5F6FDB' },
  { id: 'dark',    name: 'Dark Mode',           desc: 'Midnight — dịu mắt khi học đêm',            color: '#8B9BF5' },
  { id: 'latte',   name: 'Pastel Coffee Latte', desc: 'Kem sữa, caramel ấm áp như ly latte',       color: '#A67C52' },
  { id: 'pink',    name: 'Pastel Pink',         desc: 'Hồng pastel ngọt ngào, nữ tính',             color: '#E87A9B' },
  { id: 'vangogh', name: 'Van Gogh — Starry Night', desc: 'Bầu trời sao đêm xanh thẳm, vàng nghệ', color: '#E8C766' },
  { id: 'monet',   name: 'Monet — Sunflower Field', desc: 'Đồng hoa hướng dương, xanh lá tươi mát', color: '#6B9A6B' }
];

/* ---------- 2. ÁP DỤNG THEME ---------- */
function getCurrentTheme() {
  return document.documentElement.getAttribute('data-theme') || 'light';
}

function applyTheme(themeId, silent) {
  const valid = THEMES.some(t => t.id === themeId);
  const id = valid ? themeId : 'light';
  document.documentElement.setAttribute('data-theme', id);
  try { localStorage.setItem(DB_KEYS.theme, id); } catch (e) { /* bỏ qua nếu trình duyệt chặn */ }
  // Đánh dấu theme đang chọn trong gallery
  document.querySelectorAll('.theme-card').forEach(card => {
    card.classList.toggle('active', card.dataset.theme === id);
    const check = card.querySelector('.theme-check');
    if (check) check.textContent = card.dataset.theme === id ? '✓' : '';
  });
  if (!silent) {
    const theme = THEMES.find(t => t.id === id);
    toast('Đã chuyển sang theme: ' + theme.name, 'info');
  }
  // Báo cho các trang vẽ lại biểu đồ theo màu theme mới
  window.dispatchEvent(new Event('unispace:themechange'));
}

/* ---------- 3. XÂY DỰNG THEME GALLERY (modal dùng chung) ---------- */
function buildThemeGallery() {
  if (document.getElementById('themeModal')) return;
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'themeModal';
  overlay.innerHTML =
    '<div class="modal wide">' +
      '<div class="modal-header"><h3>🎨 Theme Gallery</h3>' +
        '<button class="modal-close" data-close aria-label="Đóng">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
        '</button></div>' +
      '<div class="modal-body">' +
        '<p class="text-soft" style="font-size:14px;margin-bottom:16px;">Chọn một phong cách bạn thích — toàn bộ website sẽ đổi màu đồng bộ và được lưu lại cho lần sau.</p>' +
        '<div class="theme-grid">' +
          THEMES.map(t =>
            '<button class="theme-card" data-theme="' + t.id + '">' +
              '<span class="theme-check"></span>' +
              '<div class="theme-thumb" style="background:' + t.color + '"></div>' +
              '<h5>' + t.name + '</h5><p>' + t.desc + '</p>' +
            '</button>').join('') +
        '</div>' +
      '</div>' +
    '</div>';
  document.body.appendChild(overlay);

  overlay.querySelectorAll('.theme-card').forEach(card => {
    card.addEventListener('click', () => applyTheme(card.dataset.theme));
  });
}

/* ---------- 4. GẮN SỰ KIỆN CHO NAVBAR ---------- */
function initThemeControls() {
  buildThemeGallery();

  const themeBtn = document.getElementById('themeBtn');
  if (themeBtn) themeBtn.addEventListener('click', () => showModal('themeModal'));

  // Menu avatar: Theme Gallery + Reset Demo Data
  const avatarBtn = document.getElementById('avatarBtn');
  const avatarMenu = document.getElementById('avatarMenu');
  if (avatarBtn && avatarMenu) {
    avatarBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      avatarMenu.classList.toggle('open');
    });
    document.addEventListener('click', function (e) {
      if (!avatarMenu.contains(e.target)) avatarMenu.classList.remove('open');
    });
    avatarMenu.querySelectorAll('button[data-action]').forEach(btn => {
      btn.addEventListener('click', function () {
        avatarMenu.classList.remove('open');
        if (btn.dataset.action === 'theme') showModal('themeModal');
        if (btn.dataset.action === 'reset') {
          if (confirm('Khôi phục toàn bộ dữ liệu demo ban đầu? Dữ liệu hiện tại sẽ bị thay thế.')) resetDemoData();
        }
      });
    });
  }

  // Nút hamburger cho mobile
  const hamburger = document.getElementById('hamburgerBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', () => mobileMenu.classList.toggle('open'));
  }

  // Nút mở Chatbox (UniBot) — xử lý trong chatbot.js, ở đây chỉ dự phòng
  const chatBtn = document.getElementById('chatBtn');
  if (chatBtn) chatBtn.addEventListener('click', () => {
    if (window.UniBot) UniBot.toggle();
  });

  // Áp dụng theme đã lưu khi vừa tải trang
  applyTheme(getCurrentTheme(), true);
}

document.addEventListener('DOMContentLoaded', initThemeControls);
