// POST /api/cancelar — cancela a assinatura no Asaas. O acesso continua até o fim do período já pago.
const { checkEnv, getUser, getPerfil, setPerfil, asaas } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ erro: 'Método não permitido.' });
  try {
    checkEnv();
    const user = await getUser(req);
    if (!user || !user.id) return res.status(401).json({ erro: 'Sua sessão expirou. Entre novamente.' });
    const p = await getPerfil(user.id);
    if (!p.asaas_subscription) return res.status(400).json({ erro: 'Você não tem assinatura ativa.' });
    await asaas('/subscriptions/' + p.asaas_subscription, { method: 'DELETE' });
    await setPerfil(user.id, { status: 'cancelado', asaas_subscription: null });
    return res.json({ ok: true, ativo_ate: p.ativo_ate });
  } catch (e) {
    console.error('cancelar', e);
    return res.status(e.status || 500).json({ erro: e.message || 'Não foi possível cancelar.' });
  }
};
