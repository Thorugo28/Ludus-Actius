# CLAUDE.md — Portal Ludus Actius

Guia para quem (pessoa ou agente) for trabalhar no front-end do portal da consultoria Ludus Actius. Leia este arquivo inteiro antes de mexer em qualquer coisa; os detalhes ficam em `docs/front/`.

## Fase atual

**Etapa 2 do roadmap (área do aluno com mock) em código**, liberada pelo Victor em 03/12/2026 depois do retorno do Miguel sobre a POC. Prontos: Início (semana Dia 1…N), Treino do dia (registro por série com autosave e fila de reenvio, "+ série", "não fiz", intervalo), Feedback da sessão e Informações. Os dados vêm de repositórios mock (`features/aluno/data/`, "banco" em `data/mock/` guardado no `localStorage`); na etapa 3 só os repositórios trocam para o Supabase. Histórico e Evolução seguem como `la-wip` (etapa 6).

- Login é **falso** nesta etapa: `AuthFacade` guarda o papel escolhido na tela `/entrar` no `localStorage` (`la.auth.mock`). Na etapa 3 vira Supabase Auth com o mesmo contrato de signals.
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
| Hospedagem | Estática gratuita com fallback de SPA (Cloudflare Pages, Netlify ou similar) |

## Regras de ouro (resumo; detalhes em `docs/front/02-convencoes.md`)

1. Componentes 100% standalone, `ChangeDetectionStrategy.OnPush`, `input()`/`output()`/`model()`, `inject()`. Nada de NgModule, `@Input`, `*ngIf`, injeção por construtor.
2. Controle de fluxo nativo: `@if`, `@for (...; track ...)`, `@switch`, `@defer`.
3. Estado em signals. RxJS só nas bordas (eventos do router, realtime). Supabase usa `async/await`.
4. **Só os repositórios (`*.repository.ts`) falam com o Supabase.** Componentes nunca importam `@supabase/supabase-js`.
5. Container (smart) orquestra estado; componente de apresentação (dumb) só recebe `input()` e emite `output()`.
6. Todo erro passa por `ErrorAdapter.adapt()` e vira `AppError` com mensagem em português para o usuário.
7. Estilo só com tokens (`var(--…)`). Nada de hex, px avulso ou fonte fora dos tokens no CSS de componente.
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
| `npm start` | Dev server em http://localhost:4200 |
| `npm run build` | Build de produção (`dist/ludus-actius`) |
| `npm test` | Testes unitários (Vitest, modo watch) |
| `npm run test:coverage` | Uma passada com cobertura; falha abaixo de 70% |
| `npm run e2e` | Playwright (projetos `celular` e `desktop`). Sem os navegadores do Playwright instalados, use o Chrome da máquina: `PW_CHANNEL=chrome npm run e2e` |
| `npm run lint` | ESLint (regras do harness + fronteiras entre pastas) + Stylelint (tokens no CSS) + Prettier |
| `npm run format` | Prettier em tudo |
| `npm run db:types` | `supabase gen types typescript` → `src/app/core/supabase/database.types.ts` (a partir da etapa 3) |

## Onde está cada coisa

- Tokens: `src/styles/tokens.css` (única fonte). Tema Material: `src/styles/theme.scss` + `_theme-colors.scss` (gerado; tom 40 fixado em `#B32129`).
- Infra: `src/app/core/` (`errors/`, `state/`, `routing/`, `overlay/`, `auth/`, `config/`).
- Layouts e componentes reaproveitáveis: `src/app/shared/ui/`.
- Telas: `src/app/features/<feature>/`; cada feature tem seu `*.routes.ts`.
- Fakes de teste: `src/testing/` (`provideAuthFake()`).
- Aliases: `@core/*`, `@shared/*`, `@features/*`, `@env/*`, `@testing/*`.

## Como trabalhar aqui

- Decisões já tomadas estão na especificação; não reabrir sem motivo novo.
- Dúvidas para o Miguel ficam na seção "Dúvidas" da especificação, não espalhadas no código.
- Mudou o modelo de dados? Regenerar os tipos (`npm run db:types`) no mesmo PR.
- Mudou o layout da planilha? Novo importador versionado (`importador-v3`), sem alterar o v2.
- Pagamentos ficam fora do app.
