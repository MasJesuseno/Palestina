/* Admin Panel helper (CSP-compliant, zero inline JS) */
(function () {
  'use strict';

  document.addEventListener('submit', function (event) {
    var form = event.target.closest('form[data-confirm]');
    if (!form) return;
    var msg = form.getAttribute('data-confirm') || 'Lanjutkan tindakan ini?';
    if (!window.confirm(msg)) {
      event.preventDefault();
    }
  });
})();
