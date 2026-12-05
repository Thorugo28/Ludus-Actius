# Roadmap do MVP — Portal Ludus Actius

Dez 2026 · Victor Hugo

Este roadmap organiza o MVP em etapas. Ele segue o `CLAUDE.md`, os documentos de `docs/front/` e a especificação (`docs/especificacao-planilha-v2-modelo-de-dados.md`). Enquanto o Victor não liberar, a fase continua sendo de **preparação**: nenhum código é escrito.

## O que é o MVP

- **Site público** institucional (credibilidade e divulgação).
- **Área do aluno**: ver a semana de treino (Dia 1…N), registrar peso e repetições por série, enviar o feedback da sessão, consultar histórico e evolução.
- **Painel do treinador** (Miguel): cadastrar e convidar alunos, desativar quem parou, importar e exportar a planilha v2.
- **Publicado** em hospedagem gratuita com domínio próprio e com um termo simples de privacidade (LGPD).

Fora do app: pagamentos. O aluno que para de pagar é desativado e deixa de receber semanas novas.

## Visão geral

| # | Etapa | Depende de | Pode correr em paralelo com |
| --- | --- | --- | --- |
| 0 | Gate: feedback do Miguel sobre a POC | — | — |
| 1 | Base Angular: tokens, 3 layouts, rotas | Liberação do Victor para codar | 7 (estrutura) |
| 2 | Área do aluno com dados mockados | 0, 1 | 3 |
| 3 | Supabase: schema, RLS, login Google, convite e desativação | 1 | 2 |
| 4 | Importador da planilha v2 | 3 | 5 |
| 5 | Painel do treinador | 3, 4 | — |
| 6 | Histórico e evolução de 1RM | 2, 3 (e resposta da dúvida 11) | 5 |
| 7 | Site público | 1 e conteúdo do Miguel | 2 a 6 |
| 8 | Deploy: hospedagem gratuita + domínio | 3 a 7 | — |
| 9 | Termo de privacidade (LGPD) | 3 | 8 |

O front começa com dados mockados atrás dos repositórios (`*.repository.ts`). Trocar o mock pelo Supabase não toca componentes.

## Ambiente de testes locais

- Supabase local pela CLI (Docker), conforme `docs/front/01-arquitetura.md` §2.
- Planilhas de teste: **cópias** das planilhas do Miguel no Google Drive do Victor.
- Login de teste: a conta Google do Victor (fazendo papel de treinador e, com um segundo cadastro, de aluno).
- Nenhum dado real de aluno é usado fora dessas cópias.

---

## Etapa 0 — Gate: feedback do Miguel sobre a POC

**Objetivo:** validar com o Miguel a POC (`poc/index.html`) antes de construir as telas do aluno de verdade.

**Entregáveis**
- Feedback do Miguel registrado (o que manter, mudar, tirar).
- Ajustes decorrentes anotados na especificação e, se for o caso, no `docs/front/03-design-system.md`.

**Critério de pronto:** o Miguel respondeu e o Victor decidiu o que entra. **A etapa 2 não começa antes disso.** A etapa 1 pode começar, porque não depende das telas.

---

## Etapa 1 — Base Angular

**Objetivo:** projeto Angular criado e configurado conforme o harness, pronto para receber as features.

**Entregáveis**
- Projeto Angular (standalone, signals, zoneless, prefixo `la-`), aliases `@core`, `@shared`, `@features`, `@env`, `@testing`.
- `app.config.ts` com os providers de `01-arquitetura.md` §2 (locale pt-BR, Material, ErrorHandler, router com path).
- `styles/tokens.css`, `theme.scss` (Material 3 a partir do vermelho da marca), `base.css`, fontes Inter + Cinzel/EB Garamond. Só tema claro.
- Os 3 layouts: `site-layout`, `app-layout` (aluno, bottom-nav), `painel-layout` (treinador, side-nav), com o contrato de rolagem.
- Rotas de `01-arquitetura.md` §6, todas lazy, com páginas placeholder (`la-wip`).
- Infra de `core/`: `StateBase<T>`, `ErrorAdapter` + `AppError`, `GlobalErrorHandler`, `ModalService`, `ToastService`, `injectQueryParamsSync`.
- Guards já existentes, mas ligados a uma `AuthFacade` falsa (papel escolhido no mock).
- Vitest + Testing Library, ESLint + Prettier, regra de fronteira entre pastas, Playwright configurado.
- Comandos do `CLAUDE.md` preenchidos.

**Dependências:** liberação do Victor para escrever código.

**Critério de pronto**
- `npm start`, `npm test`, `npm run lint` e `npm run test:coverage` rodam sem erro.
- Navegar por todas as rotas mostra o layout certo, no celular e no desktop.
- Nenhum hex, px avulso ou fonte fora dos tokens no CSS de componente.

---

## Etapa 2 — Área do aluno com mock

**Objetivo:** o aluno consegue usar o fluxo principal no celular, com dados falsos.

**Entregáveis**
- Repositórios mock (`treino.repository`, `registro.repository`) com fábricas de `src/testing/factories/`, cobrindo casos reais da planilha (só RPE, RPE + peso, só peso, "PC", faixa "6 a 10", dia de descanso, 7–8 séries).
- **Início:** semana atual com Dia 1…N.
- **Treino do dia:** cards de exercício, registro de peso e reps por série, "+ série", "exercício não feito", autosave com debounce e fila de reenvio (`04-fluxos.md` §2).
- **Feedback da sessão:** as 4 perguntas + texto.
- **Informações:** recomendações, escala de RPE e tabela de intensidade (conteúdo fixo).
- Estados de carregando, vazio e erro em todas as telas.

**Dependências:** etapas 0 e 1.

**Critério de pronto**
- Fluxo completo (abrir semana → registrar séries → enviar feedback) funciona no celular com uma mão, coberto por um teste E2E.
- Cobertura ≥ 70%.
- Acessibilidade AA nas telas do aluno (contraste, foco, alvos de toque).
- Miguel (ou o Victor, no papel de aluno) consegue usar sem explicação.

---

## Etapa 3 — Supabase: schema, RLS, login Google, convite e desativação

**Objetivo:** backend real com segurança no banco e login Google para treinador e aluno.

**Entregáveis**
- Migrations com as tabelas da especificação (perfis, alunos, ciclos, semanas, dias, exercícios, exercícios prescritos, séries realizadas, feedback, marcas de 1RM, competições, conteúdo de referência, importações).
- **RLS em todas as tabelas**: aluno lê só o que é seu e escreve só em `series_realizadas`, `feedback_sessao` e `intervalo_texto`; treinador lê e escreve tudo dos seus alunos.
- Login Google (Supabase Auth, PKCE), `/auth/callback`, `AuthFacade` real, guards ligados ao papel.
- Trigger de criação de perfil no primeiro login.
- **Convite de aluno:** treinador cadastra nome + e-mail Google; o vínculo com `alunos` acontece no primeiro login pelo e-mail. E-mail sem convite vai para `/acesso-negado`.
- **Desativação:** aluno com `ativo = false` continua vendo o histórico, mas não recebe semanas novas (regra aplicada no banco).
- Tipos gerados (`npm run db:types`) e repositórios da etapa 2 trocados do mock para o Supabase.
- Seed local com o Miguel como treinador e alunos de teste.

**Dependências:** etapa 1. Pode correr junto com a 2.

**Critério de pronto**
- Login com a conta Google do Victor funciona no Supabase local, para treinador e para aluno convidado.
- Testes de RLS: um aluno não lê nem escreve dados de outro; um e-mail sem convite não vê nada.
- Aluno desativado não recebe semana nova e não perde acesso ao histórico.
- A área do aluno da etapa 2 funciona com dados reais sem mudar componentes.

---

## Etapa 4 — Importador da planilha v2

**Situação (04/12/2026):** em código, não commitado. Parser em `features/planilha/` (lê as duas planilhas de teste do Drive do Victor), RPC `aplicar_importacao` (migration `20261204120000_importacao.sql`, prévia = a mesma RPC em modo simulação), tela `/painel/alunos/:id/importar` e lista mínima de alunos. Testes: pgTAP da importação em `supabase/tests/importacao.test.sql`, unitários (parser com 100% das linhas e ~97% dos ramos) e E2E. As abas Planos de Competição e o resto de Informações Relevantes (macrociclo, volume) ainda não são importados: só as Recomendações, opcional.

**Objetivo:** transformar a planilha do Miguel em dados no Supabase, com prévia e sem perder registros do aluno.

**Entregáveis**
- `features/planilha/v2/` em TS puro: assinatura do template, localização dos blocos **por rótulo** (não por linha fixa), interpretadores ("80kg", "PC", "6 a 10", "4x8", "205x1", RPE convertido de data de volta para faixa).
- Entrada: arquivo .xlsx baixado do Google Sheets (como define o harness). Leitura direta pela Sheets API fica como melhoria, se o download manual incomodar o Miguel.
- Abas semanais "Planilha 1…5" de uma planilha por aluno; leitura das abas de referência (Informações Relevantes, Planos de Competição).
- Prévia com criado / alterado / ignorado / conflito.
- RPC `aplicar_importacao` numa transação, com as regras de reimportação: Supabase vence, registro do aluno nunca é apagado, arquivo bruto guardado em `importacoes`.

**Dependências:** etapa 3.

**Critério de pronto**
- Importa sem erro todas as cópias de planilha do Drive do Victor, incluindo dias com quantidades diferentes de exercícios e RPE virado data.
- Reimportar a mesma planilha não duplica nada nem apaga séries registradas.
- Assinatura diferente da v2 dá erro claro apontando a célula.
- Cobertura do parser ≥ 95%.

---

## Etapa 5 — Painel do treinador

**Situação (04/12/2026):** em código, não commitado. View `alunos_painel` (migration `20261205120000_painel_treinador.sql`, pgTAP em `supabase/tests/painel.test.sql`), telas Alunos (busca/status na URL, alertas), Novo aluno/Editar, Desativar/Reativar, Aluno, Semana (comentário, ajuste da prescrição, publicar) e Exportar (.xlsx v2 gerado no navegador, round-trip testado com o importador). Falta conferir com o Miguel e abrir um .xlsx exportado no Google Sheets de verdade.

**Objetivo:** o Miguel gerencia alunos e planilhas sozinho.

**Entregáveis**
- **Alunos:** lista com busca e status (filtro na URL), último treino, semanas sem feedback, alerta de incômodo.
- **Novo aluno / convite** e **desativar / reativar** (telas da regra criada na etapa 3).
- **Aluno:** dados, semanas, feedbacks, séries registradas.
- **Semana do aluno:** prescrição + registro lado a lado.
- **Importar:** upload, prévia, confirmação, relatório.
- **Exportar:** gera o .xlsx no layout v2 no navegador (6ª série em diante vai para comentários).

**Dependências:** etapas 3 e 4.

**Critério de pronto**
- O Miguel consegue, sem ajuda: convidar um aluno, importar a semana, ver o que o aluno registrou e exportar a planilha.
- Planilha exportada abre no Google Sheets no layout v2 e pode ser reimportada.

---

## Etapa 6 — Histórico e evolução de 1RM

> **Status (04/12/2026): em código, sem commit.** Respostas do Miguel: E1RM pela tabela de RPE do RTS como padrão provisório (ele vai passar a forma exata; trocar só `shared/utils/e1rm.ts`) e campo para o treinador informar o E1RM "de cabeça", que vale mais que o calculado. Cada nome de exercício conta separado; só diferenças triviais (maiúsculas, acento, espaço, ponto no fim) juntam sozinhas; o resto o treinador junta na tela Exercícios.

**Objetivo:** o aluno (e o Miguel) acompanha a evolução ao longo do tempo.

**Entregáveis**
- **Histórico** por exercício e período (filtros na URL), usando o catálogo de exercícios para juntar variações de nome.
- **Evolução:** gráfico (Chart.js, carregado sob demanda) de E1RM de agachamento, supino e terra, com duas fontes: E1RM do cabeçalho da semana e E1RM estimado das séries.
- Função pura `shared/utils/e1rm.ts` com a fórmula escolhida pelo Miguel.
- Mesma visão disponível no painel, por aluno.

**Dependências:** etapas 2 e 3. Precisa da resposta da dúvida 11 (como o Miguel calcula o E1RM); a dúvida 13 (catálogo de exercícios) melhora o histórico.

**Critério de pronto**
- Com várias semanas importadas e registradas, o gráfico e o histórico batem com os números da planilha.
- Resumo em texto acima do gráfico (acessível sem ver o gráfico).

---

## Etapa 7 — Site público

**Objetivo:** página institucional da Ludus Actius para dar credibilidade e captar alunos.

> **Status (04/12/2026): concluída em código, sem commit.** O Miguel aprovou a home da POC, então o site é **uma página só**, igual à POC, com as correções dele: hero, Como funciona ("Resultados constantes e base sólida."), e Faça parte (`#contato`). `/contato` leva à seção. **Em 05/12/2026 o Conheça-nos saiu a pedido do Miguel**; `/sobre` agora volta para a home. O contato é uma seção simples (WhatsApp, Instagram, e-mail), sem formulário nem passo a passo; os dados ficam em `src/app/features/site/contato/contato-site.ts` e, enquanto forem `null`, aparecem como "Em breve". Regra do CREF coberta por teste: nenhum nome de treinador no site.
>
> **Falta do Miguel:** número do WhatsApp, usuário do Instagram, e e-mail de contato. A pré-renderização (SSG) e a og-image passaram para a etapa 8, junto com o domínio.

**Entregáveis**
- Home de página única (hero, Como funciona, Faça parte; Conheça-nos removido em 05/12/2026) no `site-layout`, com a identidade da marca (Cinzel/EB Garamond, tema escuro). Cabeçalho com âncoras e botão "Entrar".
- Contatos num único arquivo de configuração, fácil de trocar.

**Dependências:** etapa 1 e **conteúdo do Miguel** (contatos).

**Critério de pronto:** o Miguel aprovou os textos e o visual, e as páginas passam no Lighthouse (SEO e acessibilidade) sem alertas graves.

---

## Pedido do Miguel (05/12/2026): papéis e conta treinador + aluno

> **Status (05/12/2026): em código, sem commit.** Migration `20261207120000_papeis_admin_responsavel.sql` (aplicar em produção com `npx supabase db push --remote`).

- **Treinador mestre** (`treinadores_autorizados.admin`): vê e altera todos os alunos, gerencia treinadores em `/painel/treinadores` e troca o treinador responsável do aluno. Todo e-mail que já estava em `treinadores_autorizados` virou mestre.
- **Treinador comum**: vê o treino de todos os alunos (só leitura) e altera só os alunos dos quais é o responsável (`alunos.treinador_id`): importar, ajustar, publicar, comentar, E1RM, dados, desativar. Cadastra aluno sempre para si.
- **Treinador que também é aluno**: basta cadastrar o e-mail dele como aluno; o painel mostra "Minha área" e a área do aluno, "Painel do treinador".
- Remover treinador só depois de passar os alunos dele para outro; ninguém remove a si mesmo nem tira o próprio "mestre".
- Recomendações gerais importadas pelo mestre num aluno de outro treinador viram recomendação só daquele aluno (não sobrescrevem as gerais do responsável).

## Etapa 8 — Deploy

**Objetivo:** portal no ar, com custo apenas do domínio.

> **Status (05/12/2026): hospedagem preparada, sem commit.** Cloudflare Workers com static assets (`wrangler.jsonc`, fallback de SPA), domínio `ludusactius.com.br` com `www` redirecionando para o principal. Configuração exata do painel em `docs/deploy-cloudflare.md`. Produção usa o mesmo projeto Supabase do Victor (decisão de 05/12/2026). **Falta:** URLs do domínio no Supabase e no Google OAuth, publicar o app OAuth, cadastrar o Miguel como treinador, SSG e og-image.

**Entregáveis**
- Projeto Supabase de produção (plano gratuito), com Google OAuth configurado para o domínio final.
- Hospedagem estática gratuita (Cloudflare Pages, Netlify ou similar) com fallback de SPA e build automático a partir do repositório.
- Domínio registrado e apontado, com HTTPS.
- `environment.prod.ts` só com valores públicos (URL e chave publishable).
- Acompanhamento dos limites do plano gratuito (pausa por inatividade, armazenamento).
- Site público: pré-renderização (SSG) da home para SEO e prévia de link, og-image e `<meta>` com o domínio final (veio da etapa 7).

**Dependências:** etapas 3 a 7. Precisa da decisão de **nome e domínio** com o Miguel.

**Critério de pronto**
- O Miguel e um aluno real fazem login no domínio final e completam o fluxo (importar → registrar → feedback).
- Nenhum segredo versionado; `service_role` só no painel do Supabase.

---

## Etapa 9 — Termo de privacidade (LGPD)

**Objetivo:** cumprir o básico da LGPD para os dados dos alunos.

**Entregáveis**
- Página de política de privacidade simples: quem é o controlador (Miguel / Ludus Actius), quais dados são coletados (nome, e-mail Google, treinos, feedbacks, incômodos), para quê, onde ficam (Supabase), por quanto tempo e como pedir exclusão.
- Aceite no primeiro login (registro de data do aceite no perfil).
- Caminho para o treinador excluir os dados de um aluno a pedido.

**Dependências:** etapa 3. Precisa do Miguel validar o texto (é ele quem responde pelos dados).

**Critério de pronto:** termo publicado, aceite registrado no primeiro login, e exclusão a pedido testada.

---

## Pós-MVP (não entra agora)

- Upload do vídeo de execução pelo aluno.
- Notificações (semana nova, feedback recebido).
- PWA: instalar na tela inicial e treino do dia totalmente offline.
- Edição no portal das abas Informações Relevantes e Planos de Competição (hoje continuam na planilha).
- Leitura direta da planilha pela Google Sheets API, se o upload de .xlsx não for suficiente.

## Pendências com o Miguel que afetam o roadmap

| Pendência | Afeta |
| --- | --- |
| Feedback da POC | Etapa 2 (gate) |
| Fórmula do E1RM (dúvida 11) | Etapa 6 |
| Catálogo de exercícios (dúvida 13) | Etapa 6 |
| Prints das abas Informações Relevantes e Planos de Competição | Etapas 4 e 2 (tela Informações) |
| Conteúdo do site, logo vetorial, cores e fontes oficiais | Etapa 7 |
| Nome e domínio | Etapa 8 |
| Texto e responsabilidade da LGPD | Etapa 9 |
| Prioridades | Ordem das etapas 5 a 7 |
