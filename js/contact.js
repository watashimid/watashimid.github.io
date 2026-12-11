'use strict';

document.addEventListener('DOMContentLoaded', function () {
  const copyBtn = document.getElementById('copyPhoneBtn');
  if (!copyBtn) return;

  copyBtn.addEventListener('click', function () {
    const phone = '0378119474';
    // Ưu tiên Clipboard API, dự phòng cho trình duyệt cũ
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(phone)
        .then(() => toast('Đã sao chép số điện thoại: ' + phone))
        .catch(() => fallbackCopy(phone));
    } else {
      fallbackCopy(phone);
    }
  });

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      toast('Đã sao chép số điện thoại: ' + text);
    } catch (e) {
      toast('Không sao chép được. Số điện thoại: ' + text, 'info');
    }
    ta.remove();
  }
});
