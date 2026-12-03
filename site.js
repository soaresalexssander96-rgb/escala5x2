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

    // Preço com promoção: "de R$ 97,00 por R$ 29,90" até a data, depois só o preço normal.
    var hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
    var promo = !!(C.PRECO_PROMO && C.PROMO_ATE && hoje <= C.PROMO_ATE);
    var ate = (C.PROMO_ATE || '').split('-').reverse().slice(0, 2).join('/');
    window.PROMO_ATIVA = promo;
    document.querySelectorAll('[data-preco]').forEach(function (el) {
      el.textContent = '';
      if (promo) {
        var de = document.createElement('s'); de.className = 'de'; de.textContent = 'R$ ' + C.PRECO;
        el.appendChild(de); el.appendChild(document.createTextNode(' R$ ' + C.PRECO_PROMO));
      } else el.appendChild(document.createTextNode('R$ ' + (C.PRECO || '')));
      var m = document.createElement('small'); m.textContent = '/mês'; el.appendChild(m);
    });
    document.querySelectorAll('[data-promo-nota]').forEach(function (el) {
      el.hidden = !promo;
      if (promo) el.textContent = 'Preço de lançamento para quem assinar até ' + ate + '. Quem assinar até lá mantém R$ ' + C.PRECO_PROMO + ' enquanto a assinatura estiver ativa. Depois, R$ ' + C.PRECO + '/mês.';
    });
    document.querySelectorAll('[data-promo-linha]').forEach(function (el) {
      el.hidden = !promo;
      if (promo) el.textContent = 'Lançamento: de R$ ' + C.PRECO + ' por R$ ' + C.PRECO_PROMO + '/mês até ' + ate + '.';
    });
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
