/* CSP-compliant lightweight GA4 & GTM loader (only loaded when configured in Admin SEO Settings) */
(function () {
  'use strict';

  var scriptEl = document.currentScript;
  if (!scriptEl) return;

  var ga4Id = (scriptEl.getAttribute('data-ga4-id') || '').trim();
  var gtmId = (scriptEl.getAttribute('data-gtm-id') || '').trim();

  if (ga4Id && /^G-[A-Z0-9]{6,16}$/i.test(ga4Id)) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', ga4Id, { anonymize_ip: true });

    var gaScript = document.createElement('script');
    gaScript.async = true;
    gaScript.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ga4Id);
    document.head.appendChild(gaScript);
  }

  if (gtmId && /^GTM-[A-Z0-9]{4,14}$/i.test(gtmId)) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });

    var gtmScript = document.createElement('script');
    gtmScript.async = true;
    gtmScript.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(gtmId);
    document.head.appendChild(gtmScript);
  }
})();
