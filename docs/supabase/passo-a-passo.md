# Supabase e login Google: passo a passo (etapa 3)

Guia para colocar o portal rodando no **projeto Supabase de teste** (`ludus-dev`) com login Google. Depois, o projeto do Miguel recebe exatamente as mesmas migrations com `supabase db push` e começa limpo.

O que fica no repositório: as migrations em `supabase/migrations/` (fonte da verdade do banco), os testes de RLS em `supabase/tests/`, o seed falso do Supabase local e o script da semana de exemplo em `supabase/dev/`.

O que **nunca** vai para o repositório nem para conversa: a senha do banco, a *secret key* / `service_role` e o *Client secret* do Google. No front entram só a URL do projeto e a chave **publishable** (pública por natureza; quem protege os dados é o RLS).

---

## Visão geral

| # | Onde | O quê | Tempo |
| --- | --- | --- | --- |
| 1 | Painel do Supabase | Copiar URL e chave publishable | 2 min |
| 2 | Google Cloud | Criar o cliente OAuth em modo Testing | 10 min |
| 3 | Painel do Supabase | Ligar o provedor Google e as URLs de retorno | 3 min |
| 4 | Terminal | `npm install` e aplicar as migrations (`db push`) | 5 min |
| 5 | SQL Editor | Se cadastrar como treinador | 1 min |
| 6 | Código | Colar URL e chave no `environment.ts` e entrar | 2 min |
| 7 | SQL Editor | Convidar um aluno de teste e criar a semana de exemplo | 3 min |
| 8 | Painel do Supabase | Ligar o hook que recusa quem não foi convidado | 2 min |

---

## 1. URL e chave publishable

1. No painel do projeto, clique em **Connect** (topo) ou vá em **Project Settings > API Keys**.
2. Copie:
   - **Project URL**: `https://<ref>.supabase.co` (o `<ref>` é o identificador do projeto; aparece também na URL do painel).
   - **Publishable key**: começa com `sb_publishable_...`. Se o projeto só mostrar as chaves legadas, use a **anon**.
3. Não copie a *secret key* nem a `service_role` para lugar nenhum do front.

## 2. Cliente OAuth no Google Cloud (modo Testing)

1. Acesse https://console.cloud.google.com e crie um projeto (ex.: "Ludus Dev").
2. Abra **Google Auth Platform** (menu ☰ > APIs e serviços > Tela de permissão OAuth leva para o mesmo lugar).
3. **Branding**: nome do app "Ludus Actius (dev)", e-mail de suporte = o seu. Em **Authorized domains**, adicione `ludusactius.com.br` (domínio de produção) e `<ref>.supabase.co`. Salve.
4. **Audience**: deixe **Testing** (não publique). Em **Test users**, adicione:
   - o seu Gmail (vai ser o treinador);
   - um segundo Gmail seu, se tiver, para testar como aluno.
   Em modo Testing só esses e-mails conseguem passar pela tela do Google (limite de 100).
5. **Clients > Create client**:
   - Application type: **Web application**
   - Name: "Ludus dev local"
   - **Authorized JavaScript origins** (uma por linha):
     - `http://localhost:4200` (desenvolvimento)
     - `https://ludusactius.com.br` (produção)
     - `https://www.ludusactius.com.br` (se o `www` também abrir o site)
   - **Authorized redirect URIs**: `https://<ref>.supabase.co/auth/v1/callback`
     (o Supabase mostra essa URL pronta na tela do passo 3, campo *Callback URL*)
6. Copie o **Client ID** e o **Client secret**. O secret só vai para o painel do Supabase.

## 3. Provedor Google no Supabase

1. **Authentication > Sign In / Providers > Google**: ative, cole Client ID e Client secret, salve.
2. **Authentication > URL Configuration**:
   - **Site URL**: `http://localhost:4200` no projeto de teste; `https://ludusactius.com.br` no projeto de produção (do Miguel).
   - **Redirect URLs**: adicione as três (dá para deixar todas nos dois projetos):
     - `http://localhost:4200/auth/callback`
     - `https://ludusactius.com.br/auth/callback`
     - `https://www.ludusactius.com.br/auth/callback`

> Domínio de produção: **ludusactius.com.br**. Se no deploy (etapa 8) o `www` redirecionar para o domínio sem `www`, as entradas com `www` podem sair. Um endereço que não estiver nas listas acima faz o login voltar para a *Site URL* ou dar `redirect_uri_mismatch`.

## 4. Aplicar as migrations

No terminal, na pasta do repositório:

```bash
npm install                      # instala o @supabase/supabase-js e o CLI do Supabase (devDependency)
npx supabase login               # abre o navegador para autorizar o CLI na sua conta
npx supabase link --project-ref <ref>
npx supabase db push --remote    # mostra as migrations pendentes e pede confirmação (sem --remote o CLI 3.x mira o Supabase local)
```

- O `link` e o `db push --remote` pedem a **senha do banco** (a que você definiu ao criar o projeto). Digite só no terminal. Se não lembrar: **Project Settings > Database > Reset database password**.
- O `db push --remote` **não** roda o seed: o projeto da nuvem fica vazio, só com tabelas, funções e RLS.
- As migrations:
  1. `..._tabelas.sql`: tabelas do modelo de dados da especificação.
  2. `..._acesso_e_convites.sql`: perfil criado no 1º login, convite por e-mail, hook, `meu_acesso()`, regra de aluno desativado.
  3. `..._rls.sql`: permissões e RLS de todas as tabelas.
  4. `..._importacao.sql` (etapa 4): função `aplicar_importacao`, que grava a planilha importada (ou só simula, para a prévia).
- Projeto que já tinha as 3 primeiras: rode o mesmo `npx supabase db push --remote`; ele aplica só a que falta.

Sem o CLI (alternativa): abra **SQL Editor**, cole cada arquivo de `supabase/migrations/` **na ordem** e rode. Funciona, mas o Supabase não registra o histórico; no projeto do Miguel use sempre o `db push`.

Confira em **Table Editor**: as tabelas aparecem com o selo de RLS ligado.

## 5. Se cadastrar como treinador

No **SQL Editor**:

```sql
insert into public.treinadores_autorizados (email, nome, admin) values ('seu.email@gmail.com', 'Seu Nome', true);
```

O e-mail vai em minúsculas. `admin = true` = **treinador mestre** (vê e altera todos os alunos e gerencia treinadores). Só o primeiro mestre entra pelo SQL Editor: depois, os outros treinadores são adicionados pela tela **Painel → Treinadores** (funções `listar/salvar/remover_treinador`). A tabela continua sem acesso direto pela API. Ao aplicar a migration `20261207120000_papeis_admin_responsavel.sql`, todo e-mail que já estava na tabela virou mestre.

## 6. Ligar o front e entrar

1. Em `src/environments/environment.ts`, preencha:
   ```ts
   supabaseUrl: 'https://<ref>.supabase.co',
   supabasePublishableKey: 'sb_publishable_...',
   ```
2. `npm start` e abra http://localhost:4200/entrar.
3. **Entrar com Google** com o seu e-mail de treinador. Você deve cair em `/painel/alunos` (o painel ainda é da etapa 5; por enquanto só a navegação).

`npm run start:demo` continua abrindo o portal com login e dados falsos, sem Supabase (é o que os testes E2E usam).

## 7. Aluno de teste e semana de exemplo

O cadastro de aluno pelo painel chega na etapa 5. Até lá, pelo **SQL Editor** (depois de você já ter entrado uma vez como treinador, passo 6):

```sql
insert into public.alunos (treinador_id, nome, email_convite)
values (
  (select id from public.perfis where email = 'seu.email@gmail.com'),
  'Aluno Teste',
  'seu.segundo.email@gmail.com'
);
```

Depois abra `supabase/dev/semana-de-exemplo.sql`, troque `SEU_ALUNO_DE_TESTE@gmail.com` (última linha) pelo e-mail do aluno, cole tudo no SQL Editor e rode. Ele cria um ciclo, a semana 2 (histórico), a semana 3 (atual, com Dia 1 feito e Dia 2 começado), a semana 4 em rascunho (o aluno **não** vê), marcas de E1RM e recomendações. Pode rodar de novo para recomeçar.

Saia do portal, entre com o Gmail do aluno e confira: Início com "Semana 3 de 5", treino do dia salvando séries ("Tudo salvo"), feedback e Informações.

Para testar **desativação**: `update public.alunos set ativo = false where email_convite = '...';`. O aluno continua entrando e vendo tudo, mas não registra mais, e publicar semana nova para ele dá erro.

## 8. Hook: recusar quem não foi convidado (recomendado)

Sem o hook, qualquer Gmail que esteja nos *test users* consegue criar usuário; ele fica sem papel e o portal mostra "Acesso ainda não liberado". Com o hook, o Supabase nem cria o usuário.

1. **Authentication > Hooks** (ou **Auth Hooks**) > **Add hook** > **Before User Created**.
2. Tipo **Postgres**, schema **`private`**, função **`hook_antes_de_criar_usuario`**. Salve e ative.
3. Teste: entre com um Gmail que não é treinador nem aluno convidado. Deve aparecer "Acesso ainda não liberado".

A função já tem as permissões certas (migration 2). Se o schema `private` não aparecer na lista, avise.

---

## 9. Importar uma planilha (etapa 4)

1. Entre como treinador e abra **Alunos** (`/painel/alunos`). O aluno de teste do passo 7 aparece na lista.
2. **Importar planilha** no aluno > escolha o .xlsx (no Google Sheets: **Arquivo > Fazer download > Microsoft Excel**).
3. A prévia mostra cada aba semanal (criada ou atualizada, quantos exercícios, séries e feedbacks), os avisos da leitura (ex.: RPE que o Sheets virou data) e, na reimportação, os conflitos com o que o aluno já registrou. Nada é gravado até **Importar**.
4. Semana marcada em **Publicar** aparece para o aluno; desmarcada, fica como rascunho.
5. Reimportar a mesma planilha atualiza a prescrição sem duplicar nada; séries e feedback do portal nunca são sobrescritos.

## 10. Painel do treinador (etapa 5)

1. Aplique a migration nova (`20261205120000_painel_treinador.sql`, cria a view `alunos_painel`): `npx supabase db push --remote`.
2. Regenere os tipos: `npm run db:types` (o tipo da view foi escrito à mão em `database.types.ts` e deve bater com o gerado).
3. Em **Alunos**, confira os alertas e use **Novo aluno**; na tela do aluno, **Copiar mensagem de convite**.
4. Para testar a exportação: **Exportar** > aluno > ciclo > semanas > **Baixar .xlsx**. No Google Drive: **Novo > Upload de arquivo**, abra com o Google Planilhas e confira o layout; depois **Arquivo > Fazer download > Microsoft Excel** e reimporte no portal (não deve mudar nada).

## Como funciona o acesso

```
Treinador cadastra aluno (alunos.email_convite)
        │
Aluno clica "Entrar com Google" ──► Google ──► Supabase Auth
        │                                         │
        │                      hook: e-mail convidado ou treinador? não → recusa
        │                                         │ sim
        │                      trigger cria perfis + liga alunos.perfil_id
        ▼
/auth/callback ──► meu_acesso() ──► papel 'treinador' → /painel (se também for aluno, "Minha área" leva a /app)
                                    papel 'aluno'     → /app
                                    sem papel         → /acesso-negado
```

Uma conta pode ser **treinador e aluno** ao mesmo tempo (o treinador que treina a si mesmo): basta cadastrar o e-mail dele também como aluno. `meu_acesso()` devolve `papel` (o principal), `aluno_id` (preenchido se também é aluno), `treinador` e `admin`. Cada aluno tem um **treinador responsável** (`alunos.treinador_id`); só o mestre troca o responsável.

| Quem | Vê | Escreve |
| --- | --- | --- |
| Treinador mestre (admin) | Todos os alunos, inclusive rascunhos | Tudo de todos os alunos; lista de treinadores; troca o responsável |
| Treinador | Todos os alunos, inclusive rascunhos (só leitura nos de outro) | Só os alunos dos quais é o responsável (importar, prescrever, publicar, comentar, E1RM, dados) |
| Aluno ativo | Só o que é dele e só semanas **publicadas** | Séries, feedback, "não fiz" e intervalo (função `registrar_exercicio`) |
| Aluno desativado | O histórico dele | Nada; e não recebe semana nova (trigger) |
| Logado sem convite | Nada | Nada |
| Sem login (anon) | Nada (sem permissão em nenhuma tabela) | Nada |

## Produção

O projeto do Miguel e o deploy na Cloudflare estão em `docs/deploy-cloudflare.md`.

## Comandos úteis

| Comando | Uso |
| --- | --- |
| `npx supabase migration new <nome>` | Nova migration (toda mudança de banco é uma migration) |
| `npx supabase db push --remote` | Aplica as migrations pendentes no projeto linkado |
| `npm run db:types` | Regenera `src/app/core/supabase/database.types.ts` a partir do projeto linkado |
| `npm run db:test` | Testes de RLS (pgTAP). Precisa do Supabase local (Docker): `npx supabase start` |
| `npm run db:types:local` | Tipos a partir do Supabase local |

## Problemas comuns

| Sintoma | Causa provável |
| --- | --- |
| Google: "Error 400: redirect_uri_mismatch" | A *Authorized redirect URI* no Google não é exatamente `https://<ref>.supabase.co/auth/v1/callback` |
| Google: "Access blocked: app has not completed verification" | O e-mail não está em *Test users* |
| Depois do Google cai em `localhost:3000` ou na home | *Site URL* / *Redirect URLs* do passo 3 |
| "Unsupported provider: provider is not enabled" | Google não foi ativado no passo 3 |
| Tela "Acesso ainda não liberado" | E-mail sem convite: falta o passo 5 (treinador) ou 7 (aluno), ou o e-mail foi cadastrado diferente |
| Console: "Supabase não configurado" | `environment.ts` sem URL/chave (passo 6) |
| `permission denied for table ...` | Migration 3 não rodou, ou a tabela foi criada fora das migrations sem `grant` |
