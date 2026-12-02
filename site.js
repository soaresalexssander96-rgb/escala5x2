// Preenche textos vindos do config.js e carrega o Google Ads (se configurado).
(function () {
  var C = window.APP_CONFIG || {};
  function fill() {
    document.querySelectorAll('[data-c]').forEach(function (el) {
      var v = C[el.getAttribute('data-c')];
      if (v) el.textContent = v;
    });
    document.querySelectorAll('[data-mail]').forEach(function (el) {
      if (C.CONTATO_EMAIL) { el.href = 'mailto:' + C.CONTATO_EMAIL; el.textContent = C.CONTATO_EMAIL; }
    });
    document.querySelectorAll('[data-wa]').forEach(function (el) {
      if (C.WHATSAPP) { el.href = 'https://wa.me/' + C.WHATSAPP; el.hidden = false; } else el.hidden = true;
    });
    var y = document.getElementById('ano'); if (y) y.textContent = new Date().getFullYear();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill); else fill();

  window.gtagConv = function () {};
  if (C.GOOGLE_ADS_ID) {
    var s = document.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(C.GOOGLE_ADS_ID);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', C.GOOGLE_ADS_ID);
    window.gtagConv = function (label) {
      if (label) window.gtag('event', 'conversion', { send_to: C.GOOGLE_ADS_ID + '/' + label });
    };
  }
})();
