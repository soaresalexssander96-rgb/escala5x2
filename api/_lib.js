// Funções compartilhadas pelas rotas /api (arquivos com "_" não viram rota na Vercel).
const AS = process.env.ASAAS_BASE_URL || 'https://api-sandbox.asaas.com/v3';
const AK = process.env.ASAAS_API_KEY;

function checkEnv() {
  const faltando = ['FIREBASE_PROJECT_ID', 'FIREBASE_CLIENT_EMAIL', 'FIREBASE_PRIVATE_KEY', 'ASAAS_API_KEY'].filter(k => !process.env[k]);
  if (faltando.length) { const e = new Error('Variáveis não configuradas na Vercel: ' + faltando.join(', ')); e.status = 500; throw e; }
}

let _admin = null;
function admin() {
  if (_admin) return _admin;
  const a = require('firebase-admin');
  if (!a.apps.length) {
    a.initializeApp({ credential: a.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: String(process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n')
    })});
  }
  _admin = a;
  return a;
}
const perfis = () => admin().firestore().collection('perfis');

// Confere o login do usuário a partir do token enviado pelo navegador.
async function getUser(req) {
  const tok = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!tok) return null;
  try { const d = await admin().auth().verifyIdToken(tok); return { id: d.uid, email: d.email || '' }; }
  catch (e) { return null; }
}

async function getPerfil(uid) {
  const s = await perfis().doc(uid).get();
  return s.exists ? { id: uid, ...s.data() } : { id: uid, status: 'gratis' };
}
async function setPerfil(uid, dados) {
  await perfis().doc(uid).set({ ...dados, atualizado_em: new Date().toISOString() }, { merge: true });
}
async function perfilPorAssinatura(subId) {
  const q = await perfis().where('asaas_subscription', '==', subId).limit(1).get();
  return q.empty ? null : { id: q.docs[0].id, ...q.docs[0].data() };
}

async function asaas(path, { method = 'GET', body } = {}) {
  const r = await fetch(AS + path, {
    method,
    headers: { access_token: AK, 'Content-Type': 'application/json', 'User-Agent': 'escala5x2' },
    body: body ? JSON.stringify(body) : undefined
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error((j.errors && j.errors.map(x => x.description).join('; ')) || ('Erro no Asaas (' + r.status + ')'));
    e.status = r.status < 500 ? 400 : 502;
    throw e;
  }
  return j;
}

function hojeBR() { return new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); }

module.exports = { checkEnv, getUser, getPerfil, setPerfil, perfilPorAssinatura, asaas, hojeBR };
