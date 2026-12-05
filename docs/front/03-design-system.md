# 03 — Design system e UX

Fonte única dos tokens: `src/styles/tokens.css`. Tema Material 3: `src/styles/theme.scss`. Ajustes de componentes Material: `src/styles/material-overrides.scss`. Cores aproximadas até chegar o manual/vetor oficial (ver `docs/identidade-visual.md`); quando chegarem, só `tokens.css` e `theme.scss` mudam.

---

## 1. Pilares

| Pilar | O que significa aqui |
| --- | --- |
| **Uma mão, no meio do treino** | Telas do aluno pensadas para celular, alvos grandes, ação principal embaixo, pouco texto |
| **Marca forte, interface sóbria** | Vermelho e serifada romana para identidade (cabeçalhos, site); interface de dados limpa e legível |
| **Contenção rígida** | Uma única área de rolagem por layout; sem barra de rolagem dupla nem pulo de layout |
| **Tokens, não valores** | Todo valor visual vem de `var(--…)` |
| **Acessível** | WCAG 2.1 AA; contraste medido; foco visível; leitor de tela |

---

## 2. Cores

### 2.1 Marca

O portal é **todo escuro** (site, login, aluno e treinador), pedido do Miguel em 03/12/2026 a partir da POC. A paleta fica só em vermelho, cinza, preto e branco; o vermelho pode mudar de tom, mas sempre vermelho verdadeiro/escuro, nunca vinho. Valores iguais aos da POC (`C:\Projetos\Ludus Actius\poc\index.html`). Contrastes medidos (WCAG 2.1).

| Token | Hex | Uso |
| --- | --- | --- |
| `--la-red-500` | `#C62828` | Âncora da marca: **preenchimentos** (botão primário, avatar, opção marcada), filetes e bordas de destaque, faixas. Texto branco em cima: 5,6:1 |
| `--la-red-600` | `#A32326` | Hover/pressionado do primário (texto branco 7,4:1) |
| `--la-red-300` | `#F36B6F` | Vermelho para **texto, link, ícone e foco** sobre fundo escuro: 6,2:1 no fundo, 5,1:1 no cartão. Evitar sobre `--la-gray-800` (4,47:1) |
| `--la-gray-1000` | `#0E0E10` | Barras: cabeçalho do app/painel, barra inferior, menu lateral |
| `--la-gray-950` | `#161618` | Fundo da página (preto da marca) |
| `--la-gray-925` | `#1B1B1E` | Campos (input, textarea, opções do feedback) |
| `--la-gray-900` | `#202023` | Faixa cinza alternada do site, cartão do login, hover |
| `--la-gray-850` | `#27272B` | Cartões (`la-surface`, cartão do dia) |
| `--la-gray-800` | `#303035` | Superfície elevada: menu, diálogo, toast |
| `--la-gray-825` / `-750` / `-650` | `#2E2E33` / `#3A3A40` / `#55555B` | Borda suave / borda / borda forte (botão contornado) |
| `--la-gray-400` | `#A3A3A9` | Texto secundário (5,9:1 no cartão, 7,7:1 nas barras) |
| `--la-gray-200` | `#CFCFD3` | Texto de apoio, parágrafo de destaque (9,6:1 no cartão) |
| `--la-gray-50` | `#F2F2F2` | Texto principal e títulos (16,1:1 no fundo, 13,3:1 no cartão) |
| `--la-gray-0` | `#FFFFFF` | Texto sobre o vermelho |

Gradiente de assinatura (faixas diagonais do banner): `--la-stripes: repeating-linear-gradient(135deg, var(--la-red-500) 0 12px, transparent 12px 28px)`. Uso decorativo, nunca atrás de texto.

### 2.2 Escala completa

`tokens.css` define a rampa vermelha `--la-red-100…900` e a de cinzas `--la-gray-0…1000` (do branco ao preto), com os passos da tabela acima. Passos novos só entram conferidos com verificador de contraste.

### 2.3 Semânticas de status

| Token | Uso | Observação |
| --- | --- | --- |
| `--status-success` | Série salva, feedback enviado | Verde, **não** vermelho/verde lado a lado sem ícone (daltonismo) |
| `--status-warning` | Aviso da importação, semana sem feedback | Âmbar |
| `--status-danger` | Erro, incômodo = Sim, exclusão | Distinto do vermelho da marca (tom mais alaranjado) para não confundir "marca" com "erro" |
| `--status-info` | Dica, informação neutra | Cinza-azulado discreto |

Todo status vem com ícone e texto, nunca só cor.

### 2.4 Papéis semânticos (o que os componentes usam)

```css
/* fundos */
--color-bg-page; --color-bg-band; --color-bg-deep; --color-bg-surface; --color-bg-surface-raised;
--color-bg-field; --color-bg-muted; --color-bg-selected; --color-bg-emphasis;
/* texto */
--color-text-heading; --color-text-body; --color-text-subtle; --color-text-secondary;
--color-text-on-brand; --color-text-on-emphasis;
/* bordas e foco */
--color-border-subtle; --color-border-default; --color-border-strong; --color-focus-ring;
/* marca */
--color-brand; --color-brand-hover; --color-brand-text; --color-scrim;
```

| Papel | Onde |
| --- | --- |
| `bg-page` | Fundo do site, do login e da área de conteúdo do app/painel |
| `bg-band` | Faixas alternadas do site, rodapé, cartão do login, hover do menu lateral |
| `bg-deep` | Cabeçalho do app e do painel, barra inferior/trilho, menu lateral, barra fixa do treino |
| `bg-surface` / `bg-surface-raised` | Cartões / menus, diálogos e toast |
| `bg-field` | Inputs, textarea, opções de resposta |
| `bg-emphasis` + `text-on-emphasis` | Selo claro (RPE) |
| `brand` | Só **preenchimento**, filete e borda. Nunca texto pequeno |
| `brand-text` | Texto, link, ícone e item ativo em vermelho |

Componentes consomem **só** os papéis semânticos, nunca a rampa direto.

### 2.5 Tema escuro

**Decisão de 03/12/2026 (Miguel): o portal inteiro é escuro**, substituindo a decisão anterior de "só tema claro". Não há alternância claro/escuro: `color-scheme: dark` fixo em `tokens.css` e `index.html`. Os blocos "inverse" do tema claro deixaram de existir: o que era `--color-bg-inverse` virou `--color-bg-deep` (barras) ou `--color-bg-page` (cabeçalho e hero do site).

Regras práticas:

- Vermelho como cor de texto é sempre `--color-brand-text`; o `--color-brand` (`#C62828`) dá só 3,1:1 no fundo e fica para áreas preenchidas.
- Elevação por cor de superfície (`page` → `surface` → `surface-raised`) e borda; sombra quase não aparece no escuro.
- Status usam os tons claros (`--status-*`) com fundo translúcido (`--status-*-bg`); preenchimento verde com texto branco é `--status-success-fill`.

---

## 3. Tipografia

| Papel | Fonte | Uso |
| --- | --- | --- |
| Display | **Cinzel** (Google Fonts, 600/700) | Logotipo textual, títulos do site, título de página no app (caixa alta, espaçamento +0,04em). Nunca em texto corrido nem em número |
| Texto do site | **EB Garamond** (400/500/italic) | Parágrafos do site público ("Como funciona", "Faça parte") |
| Interface | **Inter** (400/500/600) ou a pilha do sistema | Tudo no app: rótulos, campos, tabelas, botões. Serifadas em 14–16 px no celular perdem legibilidade, por isso a UI é sem serifa |
| Números | Fonte de interface com `font-variant-numeric: tabular-nums` | Cargas, reps, RPE, datas em tabelas (colunas alinhadas sem fonte mono) |

> Cinzel e EB Garamond são as alternativas gratuitas às fontes estimadas da marca (Trajan/Garamond). Inter na UI foi confirmada pelo Victor em dez/2026.

### Escala (base 16 px, mobile first)

```css
--font-xs:   0.75rem;   /* 12 — legendas, metadados */
--font-sm:   0.875rem;  /* 14 — rótulos, texto secundário, células densas no painel */
--font-base: 1rem;      /* 16 — corpo e inputs (evita zoom no iOS) */
--font-lg:   1.125rem;  /* 18 — nome do exercício, títulos de seção */
--font-xl:   1.375rem;  /* 22 — títulos de cartão / página no celular */
--font-2xl:  1.75rem;   /* 28 — título de página no desktop */
--font-3xl:  2.5rem;    /* 40 — hero do site */
--lh-tight: 1.2; --lh-snug: 1.3; --lh-normal: 1.45; --lh-relaxed: 1.6;
--font-weight-regular: 400; --font-weight-medium: 500; --font-weight-semibold: 600; --font-weight-bold: 700;
```

O painel do treinador (desktop) pode usar `--font-sm` em tabelas densas; o app do aluno nunca desce de `--font-base` em conteúdo interativo.

---

## 4. Espaço, raio, sombra

- **Espaço:** escala de 4 px (`--space-0-5` 2 px … `--space-20` 80 px), igual em todo o projeto. Margens, paddings e gaps só com esses tokens.
- **Raio:** `--radius-sm` 4 · `--radius-md` 6 · `--radius-lg` 8 (padrão de cartão/diálogo) · `--radius-xl` 12 · `--radius-full`.
  A marca é angulosa (capacete, setas, faixas): manter raios pequenos; nada de cartões muito arredondados.
- **Sombra:** 5 níveis em preto (`--shadow-xs…xl`), discretos no fundo escuro. A elevação vem da cor de superfície (`--color-bg-surface` → `--color-bg-surface-raised`) e da borda.

---

## 5. Material 3

- Paletas geradas com semente `#B32129` (tom 40 fixado), secundária cinza neutro `#656665`, terciária neutra escura; `theme-type: dark`.
- No escuro o M3 usaria o tom 80 da primária (rosado). Por isso `theme.scss` fixa as cores de sistema nos tokens com `mat.theme-overrides`: `primary` = `--color-brand-text`, superfícies = `--color-bg-*`, `outline` = `--color-border-strong`, `error` = `--status-danger`.
- Overrides em `material-overrides.scss`: botão preenchido = `--color-brand` com texto branco; botão de contorno = texto `--color-text-heading` e borda `--color-border-strong`; botão de texto = `--color-brand-text`; menu, diálogo e toast em `--color-bg-surface-raised`.
- `MAT_FORM_FIELD_DEFAULT_OPTIONS`: `appearance: 'outline'`, `subscriptSizing: 'dynamic'`, entregue por `CAMPOS_PADRAO` (`core/config/campos-padrao.ts`) nos `providers` de quem usa `mat-form-field` (fora do `app.config` para não inchar o bundle inicial). Campos nativos simples (busca, select de filtro, textarea) usam a classe `.campo` de `features/treinador/shared/painel.css`.
- Sem Bootstrap. Grid e flex com CSS nativo e tokens.

---

## 6. Layouts e contrato de rolagem

```
html, body (height: 100%)
└─ la-root (height: 100dvh; overflow: hidden)
     └─ layout (flex column, height: 100%)
          ├─ header (flex-shrink: 0)
          ├─ main[role=main] (flex: 1; min-height: 0; overflow-y: auto)   ← única rolagem
          └─ nav inferior / footer (flex-shrink: 0; padding-bottom: env(safe-area-inset-bottom))
```

| Layout | Onde | Estrutura |
| --- | --- | --- |
| `la-site-layout` | Site público | Cabeçalho no fundo da página com logo e "Entrar" ("Minha área"/"Painel" se logado); conteúdo em faixas preto/cinza; rodapé cinza |
| `la-app-layout` | Aluno | Cabeçalho compacto (logo-símbolo, título da tela, avatar); **barra inferior** com Início · Histórico · Evolução · Informações; no desktop vira trilho lateral |
| `la-painel-layout` | Treinador | Cabeçalho e menu lateral em `--color-bg-deep`; **navegação lateral** recolhível (expandida ≈ 256 px, recolhida ≈ 64 px) com Alunos · Importar · Exportar; breadcrumb; no celular vira menu em gaveta |

A logo do cabeçalho leva sempre ao site (`/`), inclusive logado; no site, logado, o botão "Entrar" vira "Minha área" (aluno) ou "Painel" (treinador).

- `min-height: 0` no item flex é o que faz a rolagem interna funcionar; não remover.
- Use `100dvh`, não `100vh` (barra do navegador no celular).
- Pontos de quebra: `--bp-sm` 600 px, `--bp-md` 900 px, `--bp-lg` 1200 px (mobile first: estilos base são do celular).

---

## 7. Catálogo de componentes (`shared/ui`)

### 7.1 Primitivos

| Componente | Função |
| --- | --- |
| `la-logo` | Capacete vetorial (`public/marca/`) + "LUDUS ACTIUS / MMXIV". Inputs: `fundo` (`escuro` padrão, `claro` para impressão/exportação), `tamanho` (`sm`, `md`), `mostrarNome` |
| `la-surface` | Cartão base: fundo, borda, raio, sombra, padding. **Nunca** define largura, margem ou posição. Inputs: `elevation` (`none…xl`), `padding` |
| `la-page-header` | Título (Cinzel), subtítulo, ação à direita; variante com faixas diagonais da marca |
| `la-details-field` / `la-details-section` | Par rótulo-valor somente leitura e agrupamento com título |
| `la-stepper-input` | Campo numérico com − / + grandes (carga em passos de 2,5 kg, reps de 1), aceita vírgula e texto livre ("PC") |
| `la-rpe-badge` | Mostra RPE alvo ("RPE 7", "RPE 6–7") com tooltip da escala |
| `la-status-chip` | Status com ícone + texto (salvo, pendente, incômodo, descanso) |
| `la-filter-chips` | Filtros ativos com remover e "Limpar tudo" (painel) |
| `la-go-back-button` | Voltar com seta |
| `la-truncated-text` | Texto longo com "ler mais" (comentários do treinador) |

### 7.2 Domínio (dentro das features, mas com o mesmo rigor)

| Componente | Função |
| --- | --- |
| `la-dia-card` | Dia N da semana: exercícios, status de registro e feedback |
| `la-exercicio-card` | Exercício prescrito: séries × reps, carga, RPE, intervalo, comentário; contém as linhas de série |
| `la-serie-row` | Série N: carga + reps (`la-stepper-input`), marcar feita, estado do autosave |
| `la-feedback-sessao-form` | As 4 perguntas (1–5, Sim/Não) + texto livre |
| `la-evolucao-chart` | Gráfico de E1RM/carga ao longo do tempo (Chart.js, carregado com `@defer`) |
| `la-importacao-previa` | Prévia da importação semana a semana com avisos |

### 7.3 Estados de feedback (`shared/ui/feedbacks`)

| Componente | Quando |
| --- | --- |
| `la-error-retry` | Falha de carregamento, com "Tentar de novo" |
| `la-empty-state` | Lista vazia ("Nenhuma semana publicada ainda") |
| `la-not-found` | Rota inexistente |
| `la-auth-loading` | Retorno do login Google |
| `la-access-denied` | E-mail sem convite |
| `la-wip` | Tela ainda não construída |
| Skeletons | Carregamento de listas e cartões (no lugar de spinner bloqueante) |

### 7.4 Overlays

- `ModalService`: tamanhos `sm` 420 (confirmações e mensagens) · `md` 500 · `lg` 800 · `fullscreen`; no celular, `md`+ abre como bottom sheet ou tela cheia.
- Diálogos prontos: `abrirErro(msg, titulo)`, `abrirSucesso(msg, titulo)`, `confirmar({ titulo, pergunta, tipo: 'perigo' | 'padrao' }) → Promise<boolean>`.
- Toast (snackbar) para confirmações leves ("Feedback enviado").
- Spinner global só em operação bloqueante (aplicar importação); o resto usa skeleton ou estado inline.

### 7.5 Tabelas (painel do treinador)

- Classes globais em `styles/tables.css`: `.table-wrap` (rolagem horizontal, raio, superfície), `.table`, `.th-right`, `.td-num` (tabular-nums, alinhado à direita), `.td-actions`, `.td-sticky-right`.
- `<th scope="col">` sempre; `aria-label` ou `<caption>` na tabela.
- No celular, tabela vira lista de cartões; nada de tabela larga para o aluno.

---

## 8. Telas do aluno — padrões de UX

- **Treino do dia:** um `la-exercicio-card` por exercício, em coluna. Séries pré-preenchidas com a prescrição; o aluno só ajusta. Botão fixo embaixo: "Responder feedback do dia".
- Prescrição e registro visualmente distintos: prescrição em texto secundário, registro em destaque.
- Dia de descanso aparece como cartão discreto, sem ação.
- Estado do autosave sempre visível por série (ícone pequeno), e um aviso fixo se houver algo não enviado.
- Comentário do treinador em destaque no topo do dia.

---

## 9. Acessibilidade (WCAG 2.1 AA)

1. Contraste ≥ 4,5:1 em texto normal, ≥ 3:1 em texto grande e ícones. Valores medidos na §2.1.
2. Foco visível (`:focus-visible`) com `--color-focus-ring` em todo elemento interativo.
3. Alvo de toque ≥ 44 × 44 px no app do aluno (≥ 36 px no painel desktop).
4. Botões só de ícone com `aria-label`; gráficos com resumo textual (melhor marca, última marca).
5. Respeitar `prefers-reduced-motion` (sem transições de view/animações de gráfico).
6. `lang="pt-BR"` no `index.html`.
