// POST /api/assinar  — cria (ou reaproveita) a assinatura no Asaas e devolve o link de pagamento.
const { checkEnv, getUser, getPerfil, setPerfil, asaas, hojeBR } = require('./_lib');

// Até PROMO_ATE (inclusive) cobra PRECO_PROMO; depois, PRECO_MENSAL.
function precoAtual() {
  const promo = Number(String(process.env.PRECO_PROMO || '').replace(',', '.'));
  const ate = process.env.PROMO_ATE || '';
  if (promo > 0 && ate && hojeBR() <= ate) return promo;
  return Number(String(process.env.PRECO_MENSAL || '49.90').replace(',', '.'));
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ erro: 'Método não permitido.' });
  try {
    checkEnv();
    const user = await getUser(req);
    if (!user || !user.id) return res.status(401).json({ erro: 'Sua sessão expirou. Entre novamente.' });

    const { nome, documento, telefone } = req.body || {};
    const nomeOk = String(nome || '').trim().slice(0, 100);
    const doc = String(documento || '').replace(/\D/g, '');
    const fone = String(telefone || '').replace(/\D/g, '');
    if (nomeOk.length < 3) return res.status(400).json({ erro: 'Informe o nome completo ou a razão social.' });
    if (doc.length !== 11 && doc.length !== 14) return res.status(400).json({ erro: 'Informe um CPF (11 números) ou CNPJ (14 números).' });

    const p = await getPerfil(user.id);

    let customer = p.asaas_customer;
    if (!customer) {
      const c = await asaas('/customers', { method: 'POST', body: {
        name: nomeOk, cpfCnpj: doc, email: user.email, mobilePhone: fone || undefined, externalReference: user.id
      }});
      customer = c.id;
    }

    let sub = p.asaas_subscription;
    if (sub) {
      try { const s = await asaas('/subscriptions/' + sub); if (s.deleted || s.status !== 'ACTIVE') sub = null; }
      catch (e) { sub = null; }
    }
    if (!sub) {
      const s = await asaas('/subscriptions', { method: 'POST', body: {
        customer,
        billingType: 'UNDEFINED',              // o cliente escolhe Pix, boleto ou cartão
        value: precoAtual(),
        nextDueDate: hojeBR(),
        cycle: 'MONTHLY',
        description: 'Assinatura mensal Escala 5x2',
        externalReference: user.id
      }});
      sub = s.id;
    }

    await setPerfil(user.id, { email: user.email, asaas_customer: customer, asaas_subscription: sub, nome: nomeOk, status: p.status || 'gratis' });

    const lista = await asaas(`/subscriptions/${sub}/payments`);
    const pend = (lista.data || []).filter(x => x.status === 'PENDING' || x.status === 'OVERDUE')
      .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)));
    if (!pend.length) return res.json({ url: null, mensagem: 'Não há cobrança em aberto. Se você já pagou, toque em "Já paguei".' });
    return res.json({ url: pend[0].invoiceUrl });
  } catch (e) {
    console.error('assinar', e);
    return res.status(e.status || 500).json({ erro: e.message || 'Não foi possível criar a assinatura.' });
  }
};
