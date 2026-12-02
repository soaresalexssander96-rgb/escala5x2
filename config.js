// Configurações públicas do site. Edite estes valores antes de publicar.
// A configuração web do Firebase é pública por natureza (a segurança vem das regras do Firestore).
window.APP_CONFIG = {
  NOME_PRODUTO: 'Escala 5x2',
  NOME_EMPRESA: 'Sua Empresa Ltda',          // razão social de quem vende
  CNPJ: '00.000.000/0000-00',
  CONTATO_EMAIL: 'contato@seudominio.com.br',
  WHATSAPP: '',                              // ex.: '5511999999999' (só números)
  PRECO: '29,90',                            // preço exibido no site (o valor cobrado vem da variável PRECO_MENSAL na Vercel)

  // Firebase > Configurações do projeto > Seus apps > App da Web > "firebaseConfig"
  FIREBASE: {
    apiKey: 'COLE-AQUI',
    authDomain: 'seu-projeto.firebaseapp.com',
    projectId: 'seu-projeto',
    appId: 'COLE-AQUI'
  },

  // Google Ads (opcional). Ex.: 'AW-123456789' e o rótulo da conversão de cadastro.
  GOOGLE_ADS_ID: '',
  GOOGLE_ADS_CONVERSAO_CADASTRO: '',
  GOOGLE_ADS_CONVERSAO_ASSINATURA: ''
};
