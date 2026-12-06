// Configurações públicas do site. Edite estes valores antes de publicar.
// A configuração web do Firebase é pública por natureza (a segurança vem das regras do Firestore).
window.APP_CONFIG = {
  NOME_PRODUTO: 'Escala 5x2',
  NOME_EMPRESA: '',          // razão social ou seu nome completo (deixe '' para mostrar só "Escala 5x2")
  CNPJ: '',                  // quando tiver CNPJ, coloque aqui (ex.: '12.345.678/0001-90')
  CONTATO_EMAIL: 'financeiro.cobransaas@gmail.com',         // e-mail de contato (ex.: 'contato@minhaescala5x2.com.br')
  SERVICO_PRECO: '197,00', // "Feito para você": montamos a escala (aparece no site só se WHATSAPP estiver preenchido)
  TERMOS_VERSAO: '2026-12-02', // mude a data sempre que alterar os Termos ou a Privacidade: todos aceitam de novo
  WHATSAPP: '',                              // ex.: '5511999999999' (só números)
  // Preços exibidos no site. Mantenha iguais às variáveis da Vercel (PRECO_MENSAL, PRECO_PROMO, PROMO_ATE).
  PRECO: '49,90',          // preço normal
  PRECO_PROMO: '29,90',    // preço promocional (deixe '' para não ter promoção)
  PROMO_ATE: '2026-12-16', // último dia da promoção (ano-mês-dia)

  // Firebase > Configurações do projeto > Seus apps > App da Web > "firebaseConfig"
  FIREBASE: {
    apiKey: 'AIzaSyCSxrJfs5VerRt5pXvGbX_5WD8gpvi8rV4',
    authDomain: 'escala5x2-2c575.firebaseapp.com',
    projectId: 'escala5x2-2c575',
    appId: '1:199846550958:web:df025664436c00d1e9bc3f'
  },

  // Google Ads (opcional). Ex.: 'AW-123456789' e o rótulo da conversão de cadastro.
  GOOGLE_ADS_ID: 'AW-18616933762',
  GOOGLE_ADS_CONVERSAO_CADASTRO: 'AMd9CMmdksYdEIK7n61F',
  GOOGLE_ADS_CONVERSAO_ASSINATURA: '-wR2CMydksYdEIK7n61F'
};
