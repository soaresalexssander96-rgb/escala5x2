// POST /api/webhook-asaas — o Asaas avisa aqui quando uma cobrança é paga, vence ou é cancelada.
// Configure no Asaas: Integrações > Webhooks, URL https://SEU-DOMINIO/api/webhook-asaas,
// com o mesmo token de autenticação da variável ASAAS_WEBHOOK_TOKEN.
const crypto = require('crypto');
const { getPerfil, setPerfil, perfilPorAssinatura } = require('./_lib');

function tokenOk(recebido, esperado) {
  const a = crypto.createHash('sha256').update(String(recebido || '')).digest();
  const b = crypto.createHash('sha256').update(String(esperado || '')).digest();
  return crypto.timingSafeEqual(a, b);
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const esperado = process.env.ASAAS_WEBHOOK_TOKEN;
  if (!esperado || !tokenOk(req.headers['asaas-access-token'], esperado)) return res.status(401).json({ erro: 'Token inválido.' });

  try {
    const ev = req.body || {};
    const tipo = ev.event;
    const pay = ev.payment || null;
    const subObj = ev.subscription || null;
    const subId = (pay && pay.subscription) || (subObj && subObj.id) || null;
    const ref = (pay && pay.externalReference) || (subObj && subObj.externalReference) || null;

    let p = subId ? await perfilPorAssinatura(subId) : null;
    if (!p && ref && /^[A-Za-z0-9]{20,40}$/.test(ref)) p = await getPerfil(ref);
    if (!p || (!p.asaas_subscription && !p.asaas_customer)) return res.json({ ok: true, ignorado: true });   // responder 200 evita que o Asaas pause a fila

    let patch = null;
    if (tipo === 'PAYMENT_CONFIRMED' || tipo === 'PAYMENT_RECEIVED') {
      const base = new Date(((pay && pay.dueDate) || new Date().toISOString().slice(0, 10)) + 'T12:00:00Z');
      base.setUTCMonth(base.getUTCMonth() + 1);
      base.setUTCDate(base.getUTCDate() + 3);                            // 3 dias de tolerância
      let ate = base.toISOString().slice(0, 10);
      if (p.ativo_ate && p.ativo_ate > ate) ate = p.ativo_ate;
      patch = { status: 'ativo', ativo_ate: ate };
    } else if (tipo === 'PAYMENT_OVERDUE') {
      patch = { status: 'inadimplente' };
    } else if (tipo === 'PAYMENT_REFUNDED' || tipo === 'PAYMENT_CHARGEBACK_REQUESTED') {
      patch = { status: 'inadimplente', ativo_ate: null };
    } else if (tipo === 'SUBSCRIPTION_DELETED' || tipo === 'SUBSCRIPTION_INACTIVATED') {
      patch = { status: 'cancelado' };
    }
    if (patch) await setPerfil(p.id, patch);
    return res.json({ ok: true });
  } catch (e) {
    console.error('webhook', e);
    return res.status(500).json({ erro: 'Falha ao processar.' });
  }
};
