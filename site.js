// Preenche textos vindos do config.js e carrega o Google Ads (se configurado).
(function () {
  var C = window.APP_CONFIG || {};
  function fill() {
    document.querySelectorAll('[data-if]').forEach(function (el) {
      el.hidden = !C[el.getAttribute('data-if')];
    });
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
    document.querySelectorAll('[data-promo-val]').forEach(function (el) { el.textContent = promo ? C.PRECO_PROMO : (C.PRECO || ''); });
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

  // ---------- Cookies (LGPD) ----------
  // Essenciais (login e preferências) funcionam sempre. Google Ads só carrega com consentimento.
  var KEY = 'cookies_escala5x2';
  function lerConsent() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function gravarConsent(v) { try { localStorage.setItem(KEY, JSON.stringify({ escolha: v, em: new Date().toISOString() })); } catch (e) {} }

  var adsCarregado = false;
  window.gtagConv = function () {};
  function carregarAds() {
    if (adsCarregado || !C.GOOGLE_ADS_ID) return;
    adsCarregado = true;
    var s = document.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(C.GOOGLE_ADS_ID);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', C.GOOGLE_ADS_ID);
    window.gtagConv = function (label, valor) {
      if (!label) return;
      var ev = { send_to: C.GOOGLE_ADS_ID + '/' + label };
      if (valor) { ev.value = valor; ev.currency = 'BRL'; }
      window.gtag('event', 'conversion', ev);
    };
  }

  function banner() {
    var b = document.getElementById('cookieBar');
    if (b) { b.hidden = false; return; }
    var st = document.createElement('style');
    st.textContent = '#cookieBar{position:fixed;left:12px;right:12px;bottom:12px;z-index:15;max-width:620px;margin:0 auto;background:light-dark(#fff,#10152a);color:light-dark(#0b0d14,#e8ebf5);border:1px solid light-dark(#dde2ee,#232a42);border-radius:14px;padding:16px 18px;box-shadow:0 18px 40px -18px rgba(0,0,0,.35);font:15px/1.5 Inter,system-ui,sans-serif}' +
      '#cookieBar p{margin:0 0 12px}#cookieBar a{color:light-dark(#1240e0,#8ea6ff)}#cookieBar .cb{display:flex;flex-wrap:wrap;gap:8px}' +
      '#cookieBar button{min-height:44px;padding:0 16px;border-radius:10px;font:600 15px Inter,sans-serif;cursor:pointer;border:1px solid light-dark(#dde2ee,#232a42);background:transparent;color:inherit}' +
      '#cookieBar button.ok{background:#1240e0;border-color:#1240e0;color:#fff}';
    document.head.appendChild(st);
    b = document.createElement('div');
    b.id = 'cookieBar'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Aviso de cookies');
    b.innerHTML = '<p>Usamos cookies essenciais para o login e para guardar sua escala. Com a sua permissão, usamos também cookies do Google para medir nossos anúncios. Saiba mais na <a href="/privacidade#cookies">Política de Privacidade</a>.</p>' +
      '<div class="cb"><button type="button" class="ok" data-ck="todos">Aceitar todos</button><button type="button" data-ck="essenciais">Só os essenciais</button></div>';
    b.addEventListener('click', function (e) {
      var v = e.target.getAttribute && e.target.getAttribute('data-ck');
      if (!v) return;
      gravarConsent(v); b.hidden = true;
      if (v === 'todos') carregarAds();
    });
    document.body.appendChild(b);
  }

  function iniciarCookies() {
    var c = lerConsent();
    if (c && c.escolha === 'todos') carregarAds();
    if (!c) banner();
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-cookies]');
      if (t) { e.preventDefault(); banner(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciarCookies); else iniciarCookies();
})();
