// POST /api/aceite — registra que o usuário aceitou os Termos de Uso e a Política de Privacidade.
// Fica gravado no perfil (só o servidor escreve ali), com data, versão e IP, como prova do consentimento.
const { checkEnv, getUser, setPerfil } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ erro: 'Método não permitido.' });
  try {
    checkEnv();
    const user = await getUser(req);
    if (!user || !user.id) return res.status(401).json({ erro: 'Sua sessão expirou. Entre novamente.' });
    const versao = String((req.body || {}).versao || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(versao)) return res.status(400).json({ erro: 'Versão dos termos inválida.' });
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim().slice(0, 64);
    const agente = String(req.headers['user-agent'] || '').slice(0, 300);
    await setPerfil(user.id, { email: user.email, aceite_termos: { versao, em: new Date().toISOString(), ip, agente } });
    return res.json({ ok: true });
  } catch (e) {
    console.error('aceite', e);
    return res.status(e.status || 500).json({ erro: e.message || 'Não foi possível registrar o aceite.' });
  }
};
