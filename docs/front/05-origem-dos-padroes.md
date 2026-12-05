# 05 — Origem dos padrões

Este harness parte dos padrões de arquitetura de front-end que o Victor usa no trabalho (um template Angular corporativo), adaptados para um projeto pequeno, com Supabase, login Google e uso principal no celular. Nenhuma URL, nome de sistema, credencial ou elemento de marca do template original foi trazido para cá.

## Aproveitado (com o mínimo de mudança)

| Padrão | Onde está aqui |
| --- | --- |
| Zero NgModules, tudo standalone | 01 §1, 02 §1 |
| Signals primeiro; RxJS só nas bordas | 01 §1, 02 §4 |
| OnPush obrigatório; `input()/output()/model()`; `inject()`; `@if/@for/@switch` | 02 §1 |
| Lista de anti-padrões proibidos | 02 §1 |
| Fatias por feature: dados/estado → container (smart) → apresentação (dumb) | 01 §3–4, 02 §2 |
| `StateBase<T>` (`data`, `error`, `isLoading`, `lastUpdated`) | 01 §4.2 |
| Sincronização de filtros com a URL (allow-list, coerção de tipo, URL limpa) | 01 §4.3 |
| `ErrorAdapter.adapt()` → `AppError` com mensagem segura para o usuário | 01 §7 |
| `ModalService` com tamanhos padrão e diálogos prontos de erro/sucesso/confirmação | 03 §7.4 |
| Primitivo de cartão (`surface`) que só cuida da aparência, nunca do posicionamento | 03 §7.1 |
| Catálogo de estados de feedback (erro com retry, vazio, 404, carregando auth, WIP) | 03 §7.3 |
| Tokens como fonte única; escala de espaço de 4 px; raios; 5 sombras neutras; "nada de hex no componente" | 03 §2–4 |
| Papéis semânticos de texto e superfície | 03 §2.4 |
| Tema Material 3 com tom 40 da primária fixado na cor oficial | 03 §5 |
| Contrato rígido de rolagem (`min-height: 0`, uma única área de rolagem) | 03 §6 |
| Classes padrão de tabela e coluna de ações fixa | 03 §7.5 |
| Aliases de import lidos pelo config de testes para não divergir | 01 §3 |
| Piso de cobertura de 70% nas quatro métricas | 02 §8 |
| Orçamento de CSS por componente | 01 §8 |
| Locale pt-BR, paginador em português, `subscriptSizing: 'dynamic'` | 01 §2 |
| Versão no rodapé | 01 §8 |
| Checklist de desenvolvimento de componente | 02 §10 |
| Diagramas de sequência por fluxo | 04 |

## Adaptado

| Original | Aqui | Por quê |
| --- | --- | --- |
| `HttpClientService` com cache por chave e invalidação | Repositórios sobre o supabase-js + `StateBase`; sem cache genérico | O acesso é pelo cliente do Supabase (promises), não `HttpClient`; volume de dados pequeno não justifica cache |
| Cliente de API centralizado por feature | `*.repository.ts` por agregado + tipos gerados do banco | Mesma ideia (um ponto de contato), trocando REST próprio por Postgres/PostgREST |
| Tabela de erros por status HTTP | Tabela por código Postgres/PostgREST/Auth | O Supabase devolve códigos próprios (`42501`, `PGRST116`, `23505`) |
| Guards baseados em SSO corporativo e lista de funcionalidades | `authGuard` + `papelGuard` com papel do `perfis`; segurança real em RLS | Login Google via Supabase; só dois papéis |
| Layout único com menu lateral e breadcrumb | Três layouts: site público, app do aluno (barra inferior) e painel do treinador (menu lateral + breadcrumb) | Públicos diferentes; o aluno usa celular |
| Escala de fonte base 14 px, densa | Base 16 px, mobile first; 14 px só em tabelas do painel | Uso no celular durante o treino; inputs < 16 px causam zoom no iOS |
| Fonte mono para números | `tabular-nums` na fonte de interface | Mesmo alinhamento, sem uma terceira família |
| Tema só claro | Portal todo escuro (site, login, aluno, treinador), sem alternância | Pedido do Miguel (03/12/2026): a marca é escura; aluno treina em ambiente com pouca luz |
| Paleta e tipografia institucionais | Vermelho `#C62828` (preenchimento) e `#F36B6F` (texto no escuro), preto e cinzas; Cinzel + EB Garamond (+ Inter na UI) | Identidade da Ludus Actius |
| Jest com preset Angular | Vitest (padrão atual do Angular CLI) + Testing Library + Playwright | Menos configuração; mantém piso de cobertura e convenções de teste |
| Orçamento inicial de 6 MB | 500 kB aviso / 1 MB erro, com lazy de Chart.js e ExcelJS | Sem Bootstrap, editor rico nem dependências corporativas; celular em rede de academia |
| `provideZoneChangeDetection` | Zoneless | Padrão em apps Angular novos; combina com signals |
| Prefixo de seletor corporativo | `la-` | Ludus Actius |

## Descartado

| Item | Por quê |
| --- | --- |
| Config em tempo de execução (`config.json` carregado no bootstrap, sem `environment.ts`) | Servia para promover a mesma imagem de container entre ambientes. Aqui é hospedagem estática com dois ambientes e só valores públicos; `environment.ts` resolve |
| Rotas com hash (`#/`) | Existiam para não mexer em regras do servidor e preservar parâmetro do SSO. Aqui o site público quer URLs limpas (SEO) e o OAuth volta com `?code=`; hospedagem estática faz fallback de SPA |
| Fluxo de SSO corporativo, troca de ticket, cookie JWT emitido por backend próprio | Substituído pelo Supabase Auth com Google |
| Integrações máquina-a-máquina, e-mail transacional, mensageria, armazenamento em volume, relatórios PDF no servidor | Não existem neste produto (aluno não é notificado; exportação é .xlsx gerado no navegador) |
| Captcha | Não há formulário público anônimo que grave dados no MVP |
| Editor de texto rico | Comentários e feedback são texto simples |
| Bootstrap via CDN junto com Material | Duas bibliotecas de layout; CSS grid/flex com tokens bastam |
| Moment.js | `provideNativeDateAdapter` + `Intl` |
| Visualizações em carrossel, KPIs em dashboard genérico, hover cards, timeline, 18 páginas de vitrine | Fora do escopo; a vitrine de componentes pode voltar como Storybook se o projeto crescer |
| Ilustrações, gradientes e fontes licenciadas institucionais | Marca de outra organização |
| Seção de backend Java (DTOs, MapStruct, Specifications, threads virtuais) | O backend aqui é Supabase; as ideias equivalentes (não expor entidade crua, transação no servidor) entraram como "repositório devolve modelo do front" e "RPC para escrita multi-tabela" |
| Deploy em container nginx/OpenShift | Hospedagem estática gratuita |
| Anomalias registradas no template (enum de change detection inválido, CSS inválido, spinner reentrante) | Viraram regra preventiva na lista de proibidos e no `ModalService`/spinner; o resto não se aplica |
