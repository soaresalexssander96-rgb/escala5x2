// Login (Firebase), salvamento na nuvem e assinatura (Asaas) da ferramenta.
{
  const C = window.APP_CONFIG || {};
  const $ = id => document.getElementById(id);
  const show = (el, on) => { el.hidden = !on; };
  const msg = (el, text, err) => { el.textContent = text || ''; el.className = 'msg' + (err ? ' err' : ''); el.hidden = !text; };
  const hoje = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  const dataBR = d => d ? d.split('-').reverse().join('/') : '';

  window.PRO = false;
  let auth = null, fs = null, user = null, prof = null, timer = null, mode = 'login', aceiteAgora = false;
  const VERSAO = C.TERMOS_VERSAO || '2026-12-02';

  const F = C.FIREBASE || {};
  if (!window.firebase || !F.apiKey || F.apiKey === 'COLE-AQUI') {
    msg($('aMsg'), 'O site ainda não foi configurado: preencha os dados do FIREBASE no arquivo config.js.', true);
    $('aBtn').disabled = true;
  } else {
    window.firebase.initializeApp(F);
    auth = window.firebase.auth();
    auth.languageCode = 'pt-BR';
    fs = window.firebase.firestore();
  }

  // ---------- telas de login ----------
  function setMode(m) {
    mode = m;
    const t = { login: ['Entrar', 'Acesse a escala da sua empresa.', 'Entrar', 'Criar conta grátis'],
                signup: ['Criar conta grátis', 'Faça o diagnóstico da sua escala 5x2. Não precisa de cartão.', 'Criar conta', 'Já tenho conta'],
                forgot: ['Recuperar senha', 'Enviaremos um link para você criar uma nova senha.', 'Enviar link', 'Voltar para o login'] }[m];
    $('aTitle').textContent = t[0]; $('aSub').textContent = t[1]; $('aBtn').textContent = t[2]; $('lSwap').textContent = t[3];
    show($('wPass'), m !== 'forgot'); show($('lForgot'), m === 'login'); show($('wTerms'), m === 'signup');
    $('aPass').autocomplete = m === 'signup' ? 'new-password' : 'current-password';
    msg($('aMsg'), '');
  }
  $('lSwap').onclick = () => setMode(mode === 'login' ? 'signup' : 'login');
  $('lForgot').onclick = () => setMode('forgot');
  if (location.hash === '#cadastro') setMode('signup');

  const erroPt = e => {
    const c = String(e && e.code || '');
    if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(c)) return 'E-mail ou senha incorretos.';
    if (/email-already-in-use/.test(c)) return 'Este e-mail já tem conta. Use "Já tenho conta".';
    if (/weak-password/.test(c)) return 'A senha precisa ter pelo menos 6 caracteres.';
    if (/invalid-email/.test(c)) return 'Digite um e-mail válido.';
    if (/too-many-requests/.test(c)) return 'Muitas tentativas. Aguarde alguns minutos.';
    if (/network-request-failed/.test(c)) return 'Sem conexão. Verifique a internet.';
    return 'Algo deu errado. Tente de novo.';
  };

  $('formAuth').onsubmit = async ev => {
    ev.preventDefault();
    if (!auth) return;
    const email = $('aEmail').value.trim(), pass = $('aPass').value;
    if (!/^\S+@\S+\.\S+$/.test(email)) return msg($('aMsg'), 'Digite um e-mail válido.', true);
    if (mode !== 'forgot' && pass.length < 6) return msg($('aMsg'), 'A senha precisa ter pelo menos 6 caracteres.', true);
    if (mode === 'signup' && !$('aTerms').checked) return msg($('aMsg'), 'Para criar a conta, marque que leu e aceita os Termos de Uso e a Política de Privacidade.', true);
    $('aBtn').disabled = true; msg($('aMsg'), 'Aguarde...');
    try {
      if (mode === 'login') {
        await auth.signInWithEmailAndPassword(email, pass);
      } else if (mode === 'signup') {
        aceiteAgora = true;
        const cred = await auth.createUserWithEmailAndPassword(email, pass);
        window.gtagConv(C.GOOGLE_ADS_CONVERSAO_CADASTRO);
        try { await cred.user.sendEmailVerification({ url: location.origin + '/app' }); } catch (e) {}
      } else {
        try { await auth.sendPasswordResetEmail(email, { url: location.origin + '/app' }); }
        catch (e) { if (!/user-not-found/.test(String(e.code))) throw e; }
        msg($('aMsg'), 'Se este e-mail tiver conta, você vai receber um link para criar uma nova senha. Confira também o spam.');
      }
    } catch (e) { msg($('aMsg'), erroPt(e), true); }
    $('aBtn').disabled = false;
  };

  // ---------- sessão ----------
  async function entrar(u) {
    user = u || null;
    if (!user) { show($('auth'), true); show($('tool'), false); show($('acts'), false); return; }
    show($('auth'), false); show($('tool'), true); show($('acts'), true);
    if (aceiteAgora) { aceiteAgora = false; try { await api('/api/aceite', { versao: VERSAO }); } catch (e) {} }
    window.DADOS_OK = false;
    window.PRO_VISTO = false; window.PRO = false;
    await carregarPerfil();
    try {
      const d = await fs.collection('empresas').doc(user.uid).get();
      const dados = d.exists ? d.data().dados : null;
      if (dados && dados.sectors) window.ESC.set(dados);
      else salvar(window.ESC.get());   // primeira vez: guarda o exemplo/rascunho atual na conta
    } catch (e) { $('saved').textContent = 'Não carregou'; }
    window.DADOS_OK = true;
    window.ESC.boasVindas();
  }

  async function carregarPerfil() {
    let data = null;
    try { const d = await fs.collection('perfis').doc(user.uid).get(); data = d.exists ? d.data() : null; } catch (e) {}
    prof = data || { status: 'gratis' };
    const ac = prof.aceite_termos;
    if (!ac || ac.versao !== VERSAO) { $('tChk').checked = false; msg($('tMsg'), ''); abrir('ovTermos'); }
    else fechar($('ovTermos'));
    const ativo = !!prof.ativo_ate && prof.ativo_ate >= hoje() && prof.status !== 'inadimplente';
    // conversão de assinatura: só quando o pagamento foi confirmado de verdade
    let pagando = false; try { pagando = localStorage.getItem('pagando_' + user.uid) === '1'; } catch (e) {}
    if (ativo && (pagando || window.PRO === false && window.PRO_VISTO)) {
      const preco = parseFloat(String(window.PROMO_ATIVA ? C.PRECO_PROMO : C.PRECO).replace(',', '.')) || 0;
      window.gtagConv(C.GOOGLE_ADS_CONVERSAO_ASSINATURA, preco);
      try { localStorage.removeItem('pagando_' + user.uid); } catch (e) {}
    }
    window.PRO_VISTO = true;
    window.PRO = ativo;
    const pill = $('pill');
    if (ativo && prof.status === 'cancelado') { pill.textContent = 'Acesso até ' + dataBR(prof.ativo_ate); pill.className = 'pill'; }
    else if (ativo) { pill.textContent = 'Assinante'; pill.className = 'pill okp'; }
    else if (prof.status === 'inadimplente') { pill.textContent = 'Pagamento pendente'; pill.className = 'pill warn'; }
    else { pill.textContent = 'Plano grátis'; pill.className = 'pill'; }
    show($('bAssinar'), !ativo);
    show($('bPaguei'), !ativo && !!prof.asaas_subscription);
    show($('bCancelar'), ativo && prof.status === 'ativo' && !!prof.asaas_subscription);
    if (prof.nome && !$('pNome').value) $('pNome').value = prof.nome;
    window.ESC.refresh();
  }

  // ---------- salvar na nuvem ----------
  function salvar(S) {
    if (!fs || !user) return;
    clearTimeout(timer);
    $('saved').textContent = 'Salvando...';
    timer = setTimeout(async () => {
      try {
        await fs.collection('empresas').doc(user.uid).set({ dados: JSON.parse(JSON.stringify(S)), atualizado_em: new Date().toISOString() });
        $('saved').textContent = 'Salvo';
      } catch (e) { $('saved').textContent = 'Não salvou'; }
    }, 900);
  }
  window.onSave = salvar;

  // ---------- assinatura ----------
  const abrir = id => { $(id).classList.add('show'); const f = $(id).querySelector('input,button'); if (f) f.focus(); };
  const fechar = el => el.classList.remove('show');
  document.querySelectorAll('.ov').forEach(o => {
    if (o.id === 'ovTermos') return;   // o aceite não pode ser fechado sem responder
    o.addEventListener('click', e => { if (e.target === o || e.target.hasAttribute('data-close')) fechar(o); });
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.ov.show').forEach(o => { if (o.id !== 'ovTermos') fechar(o); }); });
  $('tOk').onclick = async () => {
    if (!$('tChk').checked) return msg($('tMsg'), 'Marque a caixa para confirmar que leu e aceita.', true);
    $('tOk').disabled = true; msg($('tMsg'), 'Registrando...');
    try { await api('/api/aceite', { versao: VERSAO }); await carregarPerfil(); }
    catch (e) { msg($('tMsg'), e.message, true); }
    $('tOk').disabled = false;
  };
  $('tSair').onclick = async () => { fechar($('ovTermos')); await auth.signOut(); };

  window.paywall = () => { if (!window.PRO) { msg($('pMsg'), ''); abrir('ovPay'); } };
  $('bAssinar').onclick = window.paywall;

  async function api(path, body) {
    const tok = user ? await user.getIdToken() : '';
    const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify(body || {}) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || 'Erro ' + r.status);
    return j;
  }

  $('formPay').onsubmit = async ev => {
    ev.preventDefault();
    const nome = $('pNome').value.trim(), doc = $('pDoc').value.replace(/\D/g, ''), tel = $('pTel').value;
    if (nome.length < 3) return msg($('pMsg'), 'Informe o nome completo ou a razão social.', true);
    if (doc.length !== 11 && doc.length !== 14) return msg($('pMsg'), 'Digite um CPF (11 números) ou CNPJ (14 números).', true);
    $('pBtn').disabled = true; msg($('pMsg'), 'Gerando sua cobrança...');
    try {
      const j = await api('/api/assinar', { nome, documento: doc, telefone: tel });
      if (j.url) {
        try { localStorage.setItem('pagando_' + user.uid, '1'); } catch (e) {}
        msg($('pMsg'), 'Abrindo a página de pagamento...');
        location.href = j.url;
      } else { msg($('pMsg'), j.mensagem || 'Não há cobrança em aberto.'); await carregarPerfil(); }
    } catch (e) { msg($('pMsg'), e.message, true); }
    $('pBtn').disabled = false;
  };

  $('bPaguei').onclick = async () => {
    $('bPaguei').textContent = 'Verificando...';
    await carregarPerfil();
    $('bPaguei').textContent = 'Já paguei';
    if (!window.PRO) $('saved').textContent = 'Pagamento ainda não confirmado. Pix leva alguns minutos; boleto até 3 dias úteis.';
  };

  $('bCancelar').onclick = () => { msg($('cMsg'), ''); $('canTxt').textContent = 'As próximas cobranças serão canceladas. Você continua com acesso até ' + dataBR(prof.ativo_ate) + '.'; abrir('ovCancel'); };
  $('cSim').onclick = async () => {
    $('cSim').disabled = true; msg($('cMsg'), 'Cancelando...');
    try { await api('/api/cancelar'); fechar($('ovCancel')); await carregarPerfil(); }
    catch (e) { msg($('cMsg'), e.message, true); }
    $('cSim').disabled = false;
  };

  $('bSair').onclick = async () => { await auth.signOut(); };

  // Atualiza o status ao voltar da página de pagamento.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && user && !window.PRO) carregarPerfil(); });

  if (auth) auth.onAuthStateChanged(u => { if ((u ? u.uid : null) !== (user ? user.uid : null) || !u) entrar(u); });
  else show($('auth'), true);
}
