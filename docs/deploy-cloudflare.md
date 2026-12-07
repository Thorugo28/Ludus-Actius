# Deploy na Cloudflare (etapa 8)

O portal é só arquivos estáticos (Angular) servidos pela Cloudflare como **Worker com static assets** (mais um Worker mínimo para as rotas da SPA), com build automático a cada push na `main`. O banco e o login ficam no Supabase. Custo: só o domínio `ludusactius.com.br`.

O que está no repositório para isso:

| Arquivo | Para quê |
| --- | --- |
| `wrangler.jsonc` | Nome do Worker (`ludus-actius`), pasta publicada (`dist/ludus-actius/browser`), `html_handling: drop-trailing-slash` e o Worker `worker/index.js` |
| `worker/index.js` | Só roda quando o pedido não é arquivo do build: rota da SPA (`/entrar`, `/app/...`, `/painel/...`) recebe a casca `index.csr.html` com 200; arquivo inexistente (`.js` antigo) recebe 404 |
| `src/app/app.routes.server.ts` | Páginas **pré-renderizadas** no build (`outputMode: static`): `/`, `/privacidade` e `/termos` saem como HTML pronto, legível sem JavaScript (exigência da verificação de marca do Google, 07/12/2026). Página pública nova entra nessa lista |
| `.node-version` | Node 24 no build da Cloudflare (o Angular 22 pede 22.22+ ou 24.15+) |
| `src/environments/environment.prod.ts` | URL e chave **publishable** do Supabase de produção (o projeto do Victor; ver passo 4) |

---

## 1. Criar o app no painel da Cloudflare

1. **Workers & Pages > Create application > Import a repository** e conecte o GitHub (`Thorugo28/Ludus-Actius`).
2. Preencha exatamente:

| Campo | Valor |
| --- | --- |
| Project name | `ludus-actius` (igual ao `name` do `wrangler.jsonc`) |
| Production branch | `main` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Non-production branch deploy command | `npx wrangler versions upload` (padrão) |
| Path (root directory) | `/` |
| Variáveis de build | nenhuma |

3. **Create and deploy.** O primeiro build leva alguns minutos (`npm ci` + `ng build`). No fim aparece a URL `https://ludus-actius.<sua-conta>.workers.dev`.

> Se a Cloudflare propuser outro nome ou abrir um PR mudando o `wrangler.jsonc`, mantenha `ludus-actius` nos dois lugares.

## 2. Domínio

Só depois que a zona `ludusactius.com.br` estiver **Active** na Cloudflare (nameservers propagados):

1. No Worker `ludus-actius`: **Settings > Domains & Routes > Add > Custom domain** → `ludusactius.com.br`.
2. Redirecionar `www` para o domínio principal: na zona `ludusactius.com.br`, **Rules > Overview > Templates > Redirect from WWW to root** (`https://www.*` → `https://${1}`, 301, marcar *Preservar string de consulta*). Ao implantar, a Cloudflare avisa que não há `www` com proxy: escolha **Crie um novo registro de DNS com proxy**. Não adicione o `www` como custom domain do Worker (conflita com esse registro). Resultado: `https://www.ludusactius.com.br/x` → `https://ludusactius.com.br/x`.

HTTPS é automático. Confira em **SSL/TLS** que o modo está em *Full* ou *Full (strict)* e ligue **Always Use HTTPS**.

## 3. Conferir o site no ar

- `https://ludusactius.com.br` abre a home; `https://ludusactius.com.br/contato` leva à seção Faça parte (`/sobre`, endereço antigo, volta para a home).
- Recarregar numa rota interna (ex.: `/entrar`) não dá 404 (Worker devolve a casca da SPA).
- `curl -s https://ludusactius.com.br/privacidade | grep "Quem é o responsável"` acha o texto (página pré-renderizada, sem depender de JavaScript).
- O login com Google só volta para o domínio depois dos ajustes do passo 4.

## 4. Supabase de produção

Decisão de 05/12/2026: a produção usa o **mesmo projeto Supabase do Victor** (`cyjbrmjyikliknctmhes`), que já tem as migrations e o login Google. `environment.prod.ts` aponta para ele. Consequência: `npm start` local e o site no ar gravam no **mesmo banco**; para testar sem mexer em dados reais, use `npm run start:demo`.

Ajustes no painel para o domínio funcionar:

1. Supabase > **Authentication > URL Configuration**: *Site URL* `https://ludusactius.com.br`. Em *Redirect URLs*, mantenha `http://localhost:4200/**` e acrescente `https://ludusactius.com.br/auth/callback` e `https://ludus-actius.victorhralmeida.workers.dev/auth/callback`.
2. Google Cloud > cliente OAuth > *Authorized JavaScript origins*: acrescente `https://ludusactius.com.br`. A *redirect URI* não muda (`https://cyjbrmjyikliknctmhes.supabase.co/auth/v1/callback`).
3. Google Cloud > tela de consentimento: em *Testing* só entram os e-mails da lista *Test users* (até 100). Para os alunos entrarem sem cadastro prévio no Google, publique o app (*Publish app*).
4. Cadastrar o Miguel como treinador (SQL Editor, passo 5 do `docs/supabase/passo-a-passo.md`, com o e-mail Google dele) e conferir que o hook de convite (passo 8) está ligado.
5. Antes de usar com alunos reais, apagar o aluno de teste e a semana de exemplo criados no passo 7.

Se um dia a produção for para um projeto próprio do Miguel: criar o projeto, `npx supabase link --project-ref <ref>`, `npx supabase db push --remote`, refazer o Google OAuth e trocar URL e chave em `environment.prod.ts`.

Nunca vão para o repositório: senha do banco, *secret key* / `service_role`, *Client secret* do Google.

## Problemas comuns

| Sintoma | Causa provável |
| --- | --- |
| Build falha em "Unsupported engine" ou erro do Angular CLI sobre Node | `.node-version` ausente ou Node antigo; confira o log do build |
| Deploy falha com "Missing entry-point" ou pasta não encontrada | `assets.directory` diferente da saída do build (`dist/ludus-actius/browser`) |
| 404 ao recarregar uma rota interna | `not_found_handling` fora do `wrangler.jsonc` publicado |
| `www` não redireciona | Falta a regra do passo 2.2 ou o registro DNS `www` com proxy (nuvem laranja) |
| Depois do Google volta para `localhost` | *Site URL* / *Redirect URLs* do passo 4.4 |
