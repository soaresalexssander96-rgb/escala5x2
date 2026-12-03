# Escala 5x2: site + ferramenta + assinatura

O que tem aqui:

| Arquivo | O que é |
|---|---|
| `index.html` | Página de vendas (destino dos anúncios do Google) |
| `app.html` + `app.js` | A ferramenta com login, salvamento na conta e bloqueio para não assinantes |
| `privacidade.html` | Política de Privacidade (LGPD, cookies, direitos) |
| `termos.html` | Termos de Uso (assinatura, cancelamento, arrependimento de 7 dias) |
| `api/aceite.js` | Registra o aceite dos termos (data, versão, IP) no perfil do cliente |
| `config.js` | **Configurações públicas que você edita** (preço exibido, contato, Firebase, Google Ads) |
| `site.js` | Preenche textos do config e carrega o Google Ads |
| `api/assinar.js` | Cria a assinatura no Asaas e devolve o link de pagamento |
| `api/webhook-asaas.js` | Recebe o aviso de pagamento do Asaas e libera ou bloqueia o acesso |
| `api/cancelar.js` | Cancela a assinatura (o acesso continua até o fim do mês pago) |
| `firebase/firestore.rules` | Regras de segurança do banco (cada cliente só vê os próprios dados) |
| `.env.example` | Lista das variáveis secretas que vão na Vercel |

**Como funciona para o cliente:** clica no anúncio → página de vendas → cria conta grátis → faz o diagnóstico (vê a semana 1, faltas, alertas e custos) → para ver as 4 semanas e copiar o relatório, clica em **Assinar** → paga no Asaas (Pix, boleto ou cartão) → o Asaas avisa o site → acesso liberado sozinho. Se não pagar no mês seguinte, o acesso é bloqueado sozinho.

---

## Passo 1: Firebase (login e banco de dados)

Use o projeto que você já tem ou crie um novo em **console.firebase.google.com**.

1. **Authentication → Começar → Método de login:** ative **E-mail/senha**.
2. **Authentication → Templates:** mude o idioma dos e-mails para **Português**.
3. **Firestore Database → Criar banco de dados:** modo de produção, região `southamerica-east1` (São Paulo).
4. **Firestore Database → Regras:** apague o que estiver lá, cole todo o conteúdo de `firebase/firestore.rules` e clique em **Publicar**.
5. **Configurações do projeto (engrenagem) → Geral → Seus apps → ícone `</>` (Web):** registre um app e copie o bloco `firebaseConfig`. Cole `apiKey`, `authDomain`, `projectId` e `appId` no `config.js`.
6. **Configurações do projeto → Contas de serviço → Gerar nova chave privada:** baixa um arquivo JSON. Dele saem 3 variáveis da Vercel:
   - `project_id` → `FIREBASE_PROJECT_ID`
   - `client_email` → `FIREBASE_CLIENT_EMAIL`
   - `private_key` → `FIREBASE_PRIVATE_KEY` (cole o texto inteiro, de `-----BEGIN` até `END PRIVATE KEY-----
`)

   **Esse arquivo JSON é secreto:** não coloque no GitHub nem no `config.js`.
7. Depois que o site estiver no ar (passo 3): **Authentication → Configurações → Domínios autorizados → Adicionar domínio** com o endereço da Vercel (ex.: `escala5x2.vercel.app`) e, depois, o seu domínio próprio.

> O plano grátis do Firebase (Spark) aguenta bem o começo. Não precisa colocar cartão.

## Passo 2: Asaas (cobrança)

1. Crie uma conta de testes em **sandbox.asaas.com** (dinheiro de mentira, para testar tudo antes).
2. Em **Integrações → Chaves de API**, gere uma chave → vai na Vercel (ASAAS_API_KEY).
3. Gere um texto aleatório de 40 caracteres, sem espaços (ex.: em um gerador de senhas) → vai na Vercel (ASAAS_WEBHOOK_TOKEN).
4. Em **Integrações → Webhooks**, crie um webhook:
   - **URL:** `https://seudominio.com.br/api/webhook-asaas`
   - **Token de autenticação:** o mesmo texto do item 3
   - **Eventos:** `PAYMENT_CONFIRMED`, `PAYMENT_RECEIVED`, `PAYMENT_OVERDUE`, `PAYMENT_REFUNDED`, `SUBSCRIPTION_DELETED` e `SUBSCRIPTION_INACTIVATED`
5. Quando tudo funcionar, repita na conta de produção (asaas.com) e troque na Vercel `ASAAS_API_KEY`, `ASAAS_BASE_URL=https://api.asaas.com/v3` e o webhook.

## Passo 3: GitHub + Vercel

1. Edite o `config.js` (nome da empresa, CNPJ, e-mail, WhatsApp, preço exibido, Firebase).
2. Crie um repositório no GitHub e envie todos os arquivos desta pasta.
3. Na **Vercel → Add New → Project**, importe o repositório. Não precisa mudar nada no build.
4. Em **Settings → Environment Variables**, cadastre as 9 variáveis do `.env.example`:
   `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `ASAAS_API_KEY`, `ASAAS_BASE_URL`, `ASAAS_WEBHOOK_TOKEN`, `PRECO_MENSAL`, `PRECO_PROMO`, `PROMO_ATE`
5. Clique em **Redeploy** para as variáveis valerem.
6. Em **Settings → Domains**, conecte seu domínio (ex.: escala5x2.com.br).

## Passo 4: testar antes de anunciar

1. Abra o site e crie uma conta. A ferramenta deve abrir na hora.
2. Clique em **Assinar**, use um CPF de teste válido e vá para o pagamento.
3. No painel do sandbox do Asaas, abra a cobrança e use **Confirmar pagamento** (opção de teste).
4. Volte à ferramenta e toque em **Já paguei**: deve aparecer "Assinante" e as semanas 2 a 4 liberadas.
5. Teste **Cancelar assinatura**.

Para ver seus assinantes: **Firestore Database → Dados → coleção `perfis`**. Cada documento é um cliente, com `status` e `ativo_ate`.

Para liberar alguém manualmente (ex.: um cliente que pagou por fora): abra o documento dele em `perfis` e coloque `status` = `ativo` e `ativo_ate` = `2027-01-31` (texto, no formato ano-mês-dia). Se o documento não existir, crie com o ID igual ao UID do cliente (aparece em **Authentication → Usuários**).

## Passo 5: Google Ads

1. No Google Ads, crie duas conversões do tipo **Site**: "Cadastro" e "Início de assinatura".
2. Copie o ID da conta (formato `AW-123456789`) e o **rótulo** de cada conversão.
3. Cole no `config.js` em `GOOGLE_ADS_ID`, `GOOGLE_ADS_CONVERSAO_CADASTRO` e `GOOGLE_ADS_CONVERSAO_ASSINATURA` e envie para o GitHub (a Vercel atualiza sozinha).

## Mudar o preço

O preço tem promoção automática: até `PROMO_ATE` o site mostra "de R$ 49,90 por R$ 29,90" e cobra o preço promocional. No dia seguinte passa sozinho a mostrar e cobrar o preço normal.

| Onde | Variável | Exemplo |
|---|---|---|
| Vercel (valor cobrado) | `PRECO_MENSAL` | `49.90` |
| Vercel | `PRECO_PROMO` | `29.90` |
| Vercel | `PROMO_ATE` | `2026-12-16` |
| `config.js` (valor exibido) | `PRECO`, `PRECO_PROMO`, `PROMO_ATE` | `'49,90'`, `'29,90'`, `'2026-12-16'` |

Mantenha os dois lados iguais. Na Vercel use ponto (`29.90`); no `config.js`, vírgula (`'29,90'`). Quem assinou na promoção continua pagando o valor promocional, porque a assinatura no Asaas guarda o valor de quando foi criada.

## Oferta "Feito para você"

Aparece na página de vendas só quando `WHATSAPP` está preenchido no `config.js`. O cliente chama você no WhatsApp, você cobra o valor (`SERVICO_PRECO`) por um link de pagamento do Asaas, monta a escala dele na ferramenta e libera 1 mês de assinatura editando o documento dele em `perfis` (`status` = `ativo`, `ativo_ate` = data daqui a 1 mês).

## Termos, privacidade e cookies

- O cadastro só é concluído com a caixa "Li e aceito" marcada. O aceite fica gravado em `perfis/{uid}.aceite_termos`, com data, versão, IP e navegador.
- Se você mudar os Termos ou a Privacidade, troque `TERMOS_VERSAO` no `config.js` para a data nova: todo mundo terá que aceitar de novo ao entrar.
- O aviso de cookies aparece na primeira visita. O Google Ads só é carregado se a pessoa clicar em "Aceitar todos".

## Antes de vender

- Revise a `privacidade.html` com um advogado e preencha os dados da sua empresa no `config.js`.
- A ferramenta é um simulador. Deixe claro para o cliente que acordos de compensação e a convenção coletiva devem ser conferidos com o contador dele.
