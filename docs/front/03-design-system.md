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

| Token | Hex | Uso |
| --- | --- | --- |
| `--la-red-500` | `#B32129` | Âncora da marca: botão primário, aba ativa, destaque, links em fundo claro (contraste 6,6:1 no branco) |
| `--la-red-600` | `#8F1A21` | Hover/pressionado do primário (9:1 no branco) |
| `--la-red-300` | `#EF5A5F` | Vermelho para texto/ícone **sobre fundo escuro** (5:1 no `#1E1E20`). O `#B32129` no escuro dá só 2,5:1: use apenas em áreas grandes e decorativas |
| `--la-red-50` | `#FBECEC` | Fundo de item selecionado, realce suave |
| `--la-ink-950` | `#1E1E20` | Fundo escuro da marca (site, cabeçalho do app) |
| `--la-ink-900` | `#2E2E30` | Superfície sobre fundo escuro |
| `--la-gray-700` | `#464646` | Texto forte em fundo claro |
| `--la-gray-500` | `#656665` | Texto secundário em fundo claro (5,8:1) |
| `--la-gray-200` | `#D9D9D9` | Bordas, divisores; texto em fundo escuro (11,8:1) |
| `--la-white` | `#FFFFFF` | |

Gradiente de assinatura (faixas diagonais do banner): `--la-stripes: repeating-linear-gradient(135deg, var(--la-red-500) 0 12px, transparent 12px 28px)`. Uso decorativo, nunca atrás de texto.

### 2.2 Escala completa

`tokens.css` define as rampas `--la-red-50…950` e `--la-gray-50…950` (11 passos cada), geradas a partir das âncoras acima e conferidas com verificador de contraste. Os passos intermediários são propostos na criação do projeto.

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
--color-bg-page; --color-bg-surface; --color-bg-muted; --color-bg-inverse;
--color-text-heading; --color-text-body; --color-text-secondary; --color-text-on-brand;
--color-border-subtle; --color-border-default; --color-focus-ring;
--color-brand; --color-brand-hover; --color-brand-on-dark;
```

Componentes consomem **só** os papéis semânticos, nunca a rampa direto. Assim o modo escuro é só redefinir os papéis.

### 2.5 Claro e escuro

**Decisão de dez/2026: só tema claro**, no site e no app. O preto da marca (`--color-bg-inverse`) aparece em blocos: cabeçalhos, hero e rodapé do site, cabeçalho do app e navegação do painel. Sobre esses blocos, links e ícones de marca usam `--color-brand-on-dark` (`--la-red-300`).

Os componentes continuam consumindo só os papéis semânticos, então um modo escuro futuro é só redefinir os papéis e gerar o esquema escuro do Material.

---

## 3. Tipografia

| Papel | Fonte | Uso |
| --- | --- | --- |
| Display | **Cinzel** (Google Fonts, 600/700) | Logotipo textual, títulos do site, título de página no app (caixa alta, espaçamento +0,04em). Nunca em texto corrido nem em número |
| Texto do site | **EB Garamond** (400/500/italic) | Parágrafos do site público ("Conheça-nos", "Faça parte") |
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
- **Sombra:** 5 níveis neutros (`--shadow-xs…xl`). No escuro, elevação por cor de superfície (`--la-ink-900`) e borda, não sombra.

---

## 5. Material 3

- Semente primária `#B32129` (tom 40 fixado), secundária cinza neutro `#656665`, terciária neutra escura.
- Overrides em `material-overrides.scss`: botão preenchido = `--color-brand`; botão de contorno/texto = `--color-brand` (ou `--color-brand-on-dark` no escuro); toggle selecionado = marca; paginador e expansion panel na cor de superfície.
- `MAT_FORM_FIELD_DEFAULT_OPTIONS`: `appearance: 'outline'`, `subscriptSizing: 'dynamic'`.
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
| `la-site-layout` | Site público | Cabeçalho escuro com logo e "Entrar"; conteúdo; rodapé com contato |
| `la-app-layout` | Aluno | Cabeçalho compacto (logo-símbolo, título da tela, avatar); **barra inferior** com Início · Histórico · Evolução · Informações; no desktop vira trilho lateral |
| `la-painel-layout` | Treinador | Cabeçalho escuro; **navegação lateral** recolhível (expandida ≈ 256 px, recolhida ≈ 64 px) com Alunos · Importar · Exportar; breadcrumb; no celular vira menu em gaveta |

- `min-height: 0` no item flex é o que faz a rolagem interna funcionar; não remover.
- Use `100dvh`, não `100vh` (barra do navegador no celular).
- Pontos de quebra: `--bp-sm` 600 px, `--bp-md` 900 px, `--bp-lg` 1200 px (mobile first: estilos base são do celular).

---

## 7. Catálogo de componentes (`shared/ui`)

### 7.1 Primitivos

| Componente | Função |
| --- | --- |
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

- `ModalService`: tamanhos `sm` 320 · `md` 500 · `lg` 800 · `fullscreen`; no celular, `md`+ abre como bottom sheet ou tela cheia.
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
