# CLAUDE.md — Portal Ludus Actius

Guia para quem (pessoa ou agente) for trabalhar no front-end do portal da consultoria Ludus Actius. Leia este arquivo inteiro antes de mexer em qualquer coisa; os detalhes ficam em `docs/front/`.

## Fase atual

**Etapas 3 a 7 do roadmap em código** (Supabase/RLS/login, importador, painel do treinador, histórico/evolução e site público), sem commit. Etapa 3 desde 03/12/2026. Etapa 2 (área do aluno) pronta: Início, Treino do dia (autosave + fila de reenvio), Feedback e Informações.

- Banco: migrations em `supabase/migrations/` (tabelas, acesso/convites, RLS), testes de RLS em `supabase/tests/` (pgTAP), seed falso do Supabase local em `supabase/seed.sql` e semana de exemplo em `supabase/dev/`. Passo a passo de configuração: `docs/supabase/passo-a-passo.md`.
- Login: Google via Supabase Auth (PKCE). `AuthFacade` (contrato de signals) tem duas implementações: `AuthFacadeSupabase` (padrão) e `AuthFacadeDemo` (`environment.demo`). O papel vem da RPC `meu_acesso()`; e-mail sem convite cai em `/acesso-negado`.
- Dados do aluno: repositórios abstratos com implementação Supabase como padrão; `provideDadosDemo()` troca pelos de mock no modo demonstração (`npm run start:demo`, E2E e testes de tela).
- Visual: **portal todo escuro** desde 03/12/2026 (pedido do Miguel, igual à POC): fundos preto/cinza, texto branco, vermelho `#C62828` só em preenchimento e `#F36B6F` para texto/ícone. Paleta só vermelho, cinza, preto e branco. Detalhes em `docs/front/03-design-system.md` §2.
- **Etapa 4 (importador da planilha v2) em código** desde 04/12/2026: parser em `features/planilha/` (ExcelJS carregado sob demanda), RPC `aplicar_importacao` (prévia = simulação desfeita no banco), tela `painel/alunos/:alunoId/importar` e lista mínima de alunos (a gestão completa é da etapa 5). Planilhas de teste ficam em `tmp/planilhas/` (fora do git, dados reais).
- **Etapa 5 (painel do treinador) em código** desde 04/12/2026: view `alunos_painel` (indicadores da lista, security_invoker), telas Alunos, Aluno, Semana (comentário, ajuste da prescrição, publicar) e Exportar (`exportador-v2` + `escrever-xlsx`, .xlsx gerado no navegador e reimportável). Repositórios `AlunosRepository` e `AcompanhamentoRepository`; mocks em `provideDadosTreinadorDemo()`.
- **Etapa 6 (histórico e evolução de 1RM) em código** desde 04/12/2026: telas e lógica em `shared/evolucao/` (aluno em `/app/historico` e `/app/evolucao`; painel em `/painel/alunos/:id/evolucao`), E1RM em `shared/utils/e1rm.ts` (tabela de RPE do RTS, provisória até o Miguel passar a dele), E1RM "de cabeça" do treinador em `marcas_1rm` (origem `manual`, vale mais que o estimado), catálogo de exercícios em `/painel/exercicios` (juntar/separar nomes, levantamento base). Nomes juntam sozinhos só por diferença trivial (`shared/utils/nome-exercicio.ts` = `private.nome_normalizado`). Chart.js só no `@defer` do gráfico.
- **Etapa 7 (site público) em código** desde 04/12/2026: home de página única igual à POC aprovada pelo Miguel (hero, Como funciona, Faça parte `#contato`); o Conheça-nos saiu em 05/12/2026 a pedido do Miguel. `/contato` leva à seção e `/sobre` volta para a home. Contatos (WhatsApp, Instagram, e-mail) só em `features/site/contato/contato-site.ts` (`null` = "Em breve"). Regra do CREF: nunca citar treinador por nome no site, só "Equipe Ludus" (há teste).
- **Etapa 8 (deploy) preparada** em 05/12/2026: Cloudflare Workers com static assets (`wrangler.jsonc`, `.node-version`), domínio `ludusactius.com.br`. Passo a passo em `docs/deploy-cloudflare.md`. Produção usa o **mesmo projeto Supabase do Victor** (`environment.prod.ts` = `environment.ts`): `npm start` grava no banco de produção; para testar sem dados reais, `npm run start:demo`.
- **Papéis (05/12/2026, pedido do Miguel)**: migration `20261207120000_papeis_admin_responsavel.sql`. Treinador mestre (`treinadores_autorizados.admin`) vê e altera todos os alunos e gerencia treinadores em `/painel/treinadores`; treinador comum vê todos e só altera os alunos dos quais é o responsável (`alunos.treinador_id`, só o mestre troca). Uma conta pode ser treinador e aluno ("Minha área" / "Painel do treinador"). RLS: `private.acesso_aluno()` devolve `treinador` (altera), `leitor`, `aluno`, `aluno_inativo`. Testes em `supabase/tests/papeis.test.sql`.
- **Páginas legais (07/12/2026)**: `/privacidade` e `/termos` (exigidas pelo Google para tirar o login OAuth de "Teste"), links no rodapé do site. Texto é RASCUNHO para revisão jurídica do Miguel; dados do controlador (nome, CNPJ/CPF, cidade, e-mail, prazo de guarda) só em `features/site/legal/dados-legais.ts` (`null` = "a definir" destacado). A política promete consentimento de dados de saúde no primeiro acesso: implementar na etapa 9. A home ganhou a seção "Portal Ludus Actius" (finalidade do app + links legais), pedida pela verificação de marca do Google; o nome do app na tela de consentimento deve ser exatamente "Ludus Actius".
- **Não fazer commit nem push** sem o Victor pedir.

## O produto em uma frase

Portal onde o treinador (Miguel) publica a planilha semanal de cada aluno e o aluno registra cargas, repetições e feedback pelo celular, com histórico e evolução. Tem também um site público institucional.

- Especificação funcional e modelo de dados: `docs/especificacao-planilha-v2-modelo-de-dados.md`
- Identidade visual: `docs/identidade-visual.md`
- Imagens da marca e POC visual: fora do repositório, em `C:\Projetos\Ludus Actius\Imagens` e `...\poc\index.html`

## Stack

| Camada | Escolha |
| --- | --- |
| Front | Angular 22.3 (estável em dez/2026), standalone, signals, zoneless |
| UI | Angular Material 3 com tema próprio + tokens CSS (`src/styles/tokens.css`) |
| Backend | Supabase (Postgres + RLS + Auth + Storage). **Supabase é a fonte da verdade** |
| Login | Google via Supabase Auth (`signInWithOAuth`, fluxo PKCE) para treinador e aluno |
| Planilha | Só import/export de .xlsx (layout v2 fixo). Parser isolado em TS puro |
| Gráficos | Chart.js via ng2-charts (tela Evolução) |
| Testes | Vitest (padrão do Angular CLI) + Testing Library; Playwright para E2E |
| Hospedagem | Cloudflare Workers (static assets + Worker mínimo para rotas da SPA). Site público (`/`, `/privacidade`, `/termos`) pré-renderizado no build (`@angular/ssr`, `outputMode: static`, `app.routes.server.ts`); o resto é só navegador. Sem servidor em produção |

## Regras de ouro (resumo; detalhes em `docs/front/02-convencoes.md`)

1. Componentes 100% standalone, `ChangeDetectionStrategy.OnPush`, `input()`/`output()`/`model()`, `inject()`. Nada de NgModule, `@Input`, `*ngIf`, injeção por construtor.
2. Controle de fluxo nativo: `@if`, `@for (...; track ...)`, `@switch`, `@defer`.
3. Estado em signals. RxJS só nas bordas (eventos do router, realtime). Supabase usa `async/await`.
4. **Só os repositórios (`*.repository.ts`) falam com o Supabase.** Componentes nunca importam `@supabase/supabase-js`.
5. Container (smart) orquestra estado; componente de apresentação (dumb) só recebe `input()` e emite `output()`.
6. Todo erro passa por `ErrorAdapter.adapt()` e vira `AppError` com mensagem em português para o usuário.
7. Estilo só com tokens (`var(--…)`). Nada de hex, px avulso ou fonte fora dos tokens no CSS de componente. Vermelho em texto é sempre `--color-brand-text`.
8. Mobile first: as telas do aluno são usadas no celular, durante o treino, com uma mão.
9. A segurança mora no banco (RLS). Guards de rota são conveniência de navegação, não proteção.
10. Nunca versionar segredos. No front só entram a URL do projeto Supabase e a chave pública (publishable/anon). A `service_role` nunca chega ao front.
11. Textos de interface em pt-BR; locale `pt-BR` em datas e números.
12. Cobertura mínima de 70% (linhas, branches, funções, statements); o parser/exportador da planilha mira 95%.

## Documentação do front-end

| Arquivo | Conteúdo |
| --- | --- |
| `docs/front/01-arquitetura.md` | Princípios, bootstrap, estrutura de pastas, camadas, rotas, auth, acesso a dados, erros |
| `docs/front/02-convencoes.md` | Padrões de código, nomes, estado, formulários, testes, do/don't, checklist de PR |
| `docs/front/03-design-system.md` | Tokens, cores, tipografia, Material 3, layout, catálogo de componentes, acessibilidade |
| `docs/front/04-fluxos.md` | Login, treino do dia (autosave), importação/exportação, gestão de alunos |
| `docs/front/05-origem-dos-padroes.md` | De onde veio cada padrão, o que foi adaptado e o que foi descartado |

## Comandos

| Comando | Uso |
| --- | --- |
| `npm start` | Dev server em http://localhost:4200 (Supabase configurado em `environment.ts`) |
| `npm run start:demo` | Dev server em modo demonstração: login e dados falsos, sem Supabase |
| `npm run build` | Build de produção (`dist/ludus-actius`) |
| `npm test` | Testes unitários (Vitest, modo watch) |
| `npm run test:coverage` | Uma passada com cobertura; falha abaixo de 70% |
| `npm run e2e` | Playwright (projetos `celular` e `desktop`). Sem os navegadores do Playwright instalados, use o Chrome da máquina: `PW_CHANNEL=chrome npm run e2e` |
| `npm run lint` | ESLint (regras do harness + fronteiras entre pastas) + Stylelint (tokens no CSS) + Prettier |
| `npm run format` | Prettier em tudo |
| `npm run db:types` | `supabase gen types typescript --linked` → `src/app/core/supabase/database.types.ts` |
| `npm run db:test` | Testes de RLS (pgTAP) no Supabase local (`npx supabase start`, precisa de Docker) |
| `npx wrangler deploy` | Publica `dist/ludus-actius/browser` na Cloudflare (normalmente quem roda é o build automático do painel) |
| `npx supabase db push --remote` | Aplica as migrations no projeto linkado (`npx supabase link --project-ref <ref>`) |

## Onde está cada coisa

- Tokens: `src/styles/tokens.css` (única fonte). Tema Material escuro: `src/styles/theme.scss` (cores de sistema fixadas nos tokens) + `_theme-colors.scss` (gerado).
- Marca: símbolo vetorial em `public/marca/` (usado pelo `la-logo`); favicon e apple-touch-icon em `public/`.
- Infra: `src/app/core/` (`errors/`, `state/`, `routing/`, `overlay/`, `auth/`, `config/`).
- Layouts e componentes reaproveitáveis: `src/app/shared/ui/`.
- Telas: `src/app/features/<feature>/`; cada feature tem seu `*.routes.ts`.
- Fakes de teste: `src/testing/` (`provideAuthFake()`, `provideSupabaseFake()`).
- Cliente Supabase: `src/app/core/supabase/` (token `SUPABASE_CLIENT` + tipos gerados).
- Aliases: `@core/*`, `@shared/*`, `@features/*`, `@env/*`, `@testing/*`.

## Como trabalhar aqui

- Decisões já tomadas estão na especificação; não reabrir sem motivo novo.
- Dúvidas para o Miguel ficam na seção "Dúvidas" da especificação, não espalhadas no código.
- Mudou o modelo de dados? Nova migration (`npx supabase migration new <nome>`), nunca editar uma já aplicada; regenerar os tipos (`npm run db:types`) e ajustar `supabase/tests/` no mesmo PR.
- Mudou o layout da planilha? Novo importador versionado (`importador-v3`), sem alterar o v2.
- Pagamentos ficam fora do app.
