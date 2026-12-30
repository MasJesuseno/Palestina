/* Admin Panel helper (CSP-compliant, zero inline JS) */
(function () {
  'use strict';

  // 1. Konfirmasi sebelum submit form destruktif / reset
  document.addEventListener('submit', function (event) {
    var form = event.target.closest('form[data-confirm]');
    if (!form) return;
    var msg = form.getAttribute('data-confirm') || 'Lanjutkan tindakan ini?';
    if (!window.confirm(msg)) {
      event.preventDefault();
    }
  });

  // 2. Sinkronisasi color picker <-> input hex di halaman Pengaturan Web
  document.querySelectorAll('[data-color-picker]').forEach(function (picker) {
    var targetId = picker.getAttribute('data-color-picker');
    var hexInput = document.getElementById(targetId);
    if (!hexInput) return;

    picker.addEventListener('input', function () {
      hexInput.value = picker.value.toUpperCase();
    });

    hexInput.addEventListener('input', function () {
      var val = hexInput.value.trim();
      if (/^#[0-9a-fA-F]{6}$/.test(val)) {
        picker.value = val;
      }
    });
  });

  // 3. Pratinjau langsung URL Logo, Favicon, Hero, dan OG Image
  document.querySelectorAll('[data-preview-target]').forEach(function (input) {
    var img = document.getElementById(input.getAttribute('data-preview-target'));
    if (!img) return;
    input.addEventListener('change', function () {
      var val = input.value.trim();
      if (val && (val.startsWith('/') || /^https?:\/\//i.test(val))) {
        img.src = val;
      }
    });
  });
})();
