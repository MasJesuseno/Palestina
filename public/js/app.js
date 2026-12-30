/* Program Palestina - Dompet Dhuafa: Ultra-lightweight client JS (< 1KB gzip) */
(function () {
  'use strict';

  var ALLOWED_VIDEO_HOSTS = [
    'www.youtube-nocookie.com',
    'www.youtube.com',
    'player.vimeo.com',
  ];

  // 1. Mobile navigation toggle
  var toggleBtn = document.querySelector('[data-nav-toggle]');
  var nav = document.getElementById('primary-nav');
  if (toggleBtn && nav) {
    toggleBtn.addEventListener('click', function () {
      var expanded = toggleBtn.getAttribute('aria-expanded') === 'true';
      toggleBtn.setAttribute('aria-expanded', String(!expanded));
      nav.classList.toggle('is-open', !expanded);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        toggleBtn.setAttribute('aria-expanded', 'false');
        nav.classList.remove('is-open');
        toggleBtn.focus();
      }
    });
  }

  // 2. Video Facade Pattern: mount iframe only when user clicks play
  function buildSafeEmbedUrl(rawUrl) {
    try {
      var parsed = new URL(rawUrl);
      if (parsed.protocol !== 'https:') return null;
      if (ALLOWED_VIDEO_HOSTS.indexOf(parsed.hostname.toLowerCase()) === -1) return null;
      parsed.searchParams.set('autoplay', '1');
      parsed.searchParams.set('rel', '0');
      return parsed.toString();
    } catch (_) {
      return null;
    }
  }

  document.addEventListener('click', function (event) {
    var btn = event.target.closest('[data-video-play]');
    if (!btn) return;

    var container = btn.closest('[data-video-facade]');
    if (!container || container.dataset.loaded === '1') return;

    var embedUrl = buildSafeEmbedUrl(container.dataset.embedUrl || '');
    if (!embedUrl) return;

    var iframe = document.createElement('iframe');
    iframe.src = embedUrl;
    iframe.title = container.dataset.videoTitle || 'Video Dokumentasi Program Palestina';
    iframe.setAttribute(
      'allow',
      'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
    );
    iframe.setAttribute('allowfullscreen', '');
    iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');

    container.dataset.loaded = '1';
    container.innerHTML = '';
    container.appendChild(iframe);
  });
})();
