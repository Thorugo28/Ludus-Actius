# Deploy na Cloudflare (etapa 8)

O portal é só arquivos estáticos (Angular) servidos pela Cloudflare como **Worker com static assets**, com build automático a cada push na `main`. O banco e o login ficam no Supabase. Custo: só o domínio `ludusactius.com.br`.

O que está no repositório para isso:

| Arquivo | Para quê |
| --- | --- |
| `wrangler.jsonc` | Nome do Worker (`ludus-actius`), pasta publicada (`dist/ludus-actius/browser`) e fallback de SPA (`not_found_handling: single-page-application`) |
| `.node-version` | Node 24 no build da Cloudflare (o Angular 22 pede 22.22+ ou 24.15+) |
| `src/environments/environment.prod.ts` | URL e chave **publishable** do Supabase de produção. **Ainda vazias** (ver passo 4) |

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
2. Repita para `www.ludusactius.com.br` (cria o DNS do `www` e o certificado).
3. Redirecionar `www` para o domínio principal: na zona `ludusactius.com.br`, **Rules > Overview > Templates > Redirect from WWW to root** (redirect 301, mantém caminho e query). Resultado: `https://www.ludusactius.com.br/x` → `https://ludusactius.com.br/x`.

HTTPS é automático. Confira em **SSL/TLS** que o modo está em *Full* ou *Full (strict)* e ligue **Always Use HTTPS**.

## 3. Conferir o site no ar

- `https://ludusactius.com.br` abre a home; `https://ludusactius.com.br/sobre` leva à seção Conheça-nos.
- Recarregar numa rota interna (ex.: `/entrar`) não dá 404 (fallback de SPA).
- Enquanto o passo 4 não for feito, o site público funciona normalmente e o botão **Entrar com Google** mostra erro. É esperado.

## 4. Supabase de produção (PENDENTE: projeto do Miguel)

Mesmo roteiro de `docs/supabase/passo-a-passo.md`, agora no projeto do Miguel:

1. Criar o projeto (plano gratuito, região São Paulo) na conta do Miguel.
2. `npx supabase link --project-ref <ref>` e `npx supabase db push --remote` (aplica todas as migrations; o projeto começa vazio).
3. Google OAuth (passos 2 e 3 do passo a passo). No Google Cloud, em *Authorized JavaScript origins*, inclua `https://ludusactius.com.br`; a *redirect URI* continua sendo `https://<ref>.supabase.co/auth/v1/callback`. Para alunos de verdade, o app OAuth precisa sair de *Testing* (publicar o app na tela de consentimento).
4. **Authentication > URL Configuration**: *Site URL* `https://ludusactius.com.br` e, em *Redirect URLs*, `https://ludusactius.com.br/auth/callback`.
5. Cadastrar o Miguel como treinador (passo 5) e ligar o hook de convite (passo 8).
6. Colar a **Project URL** e a chave **publishable** em `src/environments/environment.prod.ts`, fazer commit e push. A Cloudflare publica sozinha.

Nunca vão para o repositório: senha do banco, *secret key* / `service_role`, *Client secret* do Google.

## Problemas comuns

| Sintoma | Causa provável |
| --- | --- |
| Build falha em "Unsupported engine" ou erro do Angular CLI sobre Node | `.node-version` ausente ou Node antigo; confira o log do build |
| Deploy falha com "Missing entry-point" ou pasta não encontrada | `assets.directory` diferente da saída do build (`dist/ludus-actius/browser`) |
| 404 ao recarregar uma rota interna | `not_found_handling` fora do `wrangler.jsonc` publicado |
| `www` não redireciona | Falta o custom domain do `www` (passo 2.2) ou a regra do passo 2.3 |
| Depois do Google volta para `localhost` | *Site URL* / *Redirect URLs* do passo 4.4 |
