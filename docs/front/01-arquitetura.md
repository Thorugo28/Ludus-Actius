# 01 — Arquitetura do front-end

Angular standalone · signals · zoneless · Angular Material 3 · Supabase · prefixo de seletor `la-`

---

## 1. Princípios

| Decisão | Como se aplica | Consequência |
| --- | --- | --- |
| **Zero NgModules** | Componentes, pipes e diretivas standalone; providers em `app.config.ts` | Modularidade no nível do componente e da rota |
| **Signals primeiro** | `signal()`, `computed()`, `linkedSignal()`, `input()`, `model()`, `resource()` quando estável | Reatividade síncrona e granular; sem vazamento de subscription |
| **Zoneless** | `provideZonelessChangeDetection()` (padrão em apps novos) | Toda mudança de tela vem de signal; nada de `setTimeout` para "acordar" a view |
| **RxJS só nas bordas** | Router events, realtime do Supabase; converter para signal com `toSignal()` logo na fronteira | O resto do código é signals + `async/await` |
| **Fatias por feature em camadas** | `data/` (repositório + estado) → `ui/containers` (smart) → `ui/components` (dumb) | Separação rígida entre apresentação e orquestração |
| **Supabase atrás de repositórios** | Um `*.repository.ts` por agregado; tipos gerados do banco | Trocar ou mockar o backend não toca componentes |
| **Segurança no banco** | RLS em todas as tabelas; front só usa a chave pública | Guard de rota é UX, não proteção |
| **Rotas por path (não hash)** | `provideRouter(routes, withComponentInputBinding(), withViewTransitions())` | URLs limpas para o site público e retorno do OAuth com `?code=` sem conflito |
| **Planilha isolada** | `features/planilha/` em TS puro, sem Angular, versionado por layout (`v2`) | Parser testável a fundo e substituível |

---

## 2. Bootstrap e configuração

```
main.ts
  └─ bootstrapApplication(AppComponent, appConfig)
       └─ app.config.ts
            ├─ provideZonelessChangeDetection()
            ├─ provideBrowserGlobalErrorListeners()
            ├─ provideRouter(routes, withComponentInputBinding(), withViewTransitions(),
            │                withInMemoryScrolling({ scrollPositionRestoration: 'top' }))
            ├─ { provide: SUPABASE_CLIENT, useFactory: createSupabaseClient }   // etapa 3
            ├─ { provide: TitleStrategy, useExisting: PageTitleStrategy }        // título da tela + aba
            ├─ provideAppInitializer(() => inject(AuthFacade).init())
            │     └─ lê a sessão persistida e registra onAuthStateChange antes da 1ª rota
            ├─ { provide: ErrorHandler, useClass: GlobalErrorHandler }
            ├─ LOCALE_ID / MAT_DATE_LOCALE → 'pt-BR' + registerLocaleData(pt)
            ├─ provideNativeDateAdapter()
            │  (MAT_FORM_FIELD_DEFAULT_OPTIONS e MatPaginatorIntl NÃO ficam aqui: puxariam o chunk de
            │   form-field e @angular/forms para o bundle inicial. Use CAMPOS_PADRAO e PAGINADOR_PT_BR
            │   nos providers do componente/rota que usa mat-form-field ou mat-paginator.)
            └─ provideCharts(withDefaultRegisterables())   // nos providers do la-evolucao-chart (fica no pedaço do @defer)
```

> `provideAnimationsAsync()` saiu: no Angular 22 o Material anima com CSS nativo e não precisa de `@angular/animations`. Ícones usam a fonte Material Symbols (`MatIconRegistry.setDefaultFontSetClass`).

### Configuração por ambiente

Só existem valores públicos, então basta `src/environments/environment*.ts` com substituição no build:

```ts
export const environment = {
  production: false,
  supabaseUrl: 'http://127.0.0.1:54321',   // Supabase local (supabase start)
  supabasePublishableKey: '<chave pública do projeto local>',
  siteUrl: 'http://localhost:4200',         // usado no redirectTo do OAuth
};
```

- Dois ambientes: **local** (Supabase CLI em Docker) e **produção**. Um projeto Supabase de homologação só se o plano gratuito permitir e houver necessidade.
- Chave `service_role` e segredos do Google OAuth ficam só no painel do Supabase.

---

## 3. Estrutura de pastas

```
src/
├── main.ts
├── index.html                      // fontes (Google Fonts), meta viewport, theme-color
├── styles.scss                     // importa styles/* na ordem certa
├── styles/
│   ├── tokens.css                  // ÚNICA fonte de tokens (cores, tipo, espaço, raio, sombra)
│   ├── theme.scss                  // tema Material 3 (paletas a partir do vermelho da marca)
│   ├── material-overrides.scss     // ajustes de tokens dos componentes Material
│   ├── base.css                    // reset, tipografia base, foco visível
│   └── tables.css                  // classes padrão de tabela (.table-wrap, .table…)
├── environments/
├── (public/ na raiz do projeto)
│   └── marca/                      // símbolo vetorial (fundo escuro e claro); favicon e apple-touch-icon ficam em public/
├── testing/                        // fakes e fábricas de dados para testes
│   ├── supabase-fake.ts            // SupabaseClient falso (query builder encadeável)
│   └── factories/                  // makeAluno(), makeSemana(), makeExercicioPrescrito()…
└── app/
    ├── app.component.ts            // <router-outlet> + toaster
    ├── app.config.ts
    ├── app.routes.ts               // registro de rotas de topo, tudo lazy
    │
    ├── core/                       // infraestrutura singleton, sem UI de negócio
    │   ├── supabase/
    │   │   ├── supabase.client.ts  // token SUPABASE_CLIENT + factory
    │   │   └── database.types.ts   // GERADO (supabase gen types) — não editar à mão
    │   ├── auth/
    │   │   ├── auth.facade.ts      // login, logout, sessão, perfil, papel (signals)
    │   │   ├── perfil.repository.ts
    │   │   ├── auth.guards.ts      // authGuard, papelGuard('treinador' | 'aluno'), anonGuard
    │   │   └── auth.types.ts
    │   ├── errors/
    │   │   ├── app-error.ts
    │   │   ├── error-adapter.ts    // PostgrestError | AuthError | TypeError(fetch) → AppError
    │   │   └── global-error-handler.ts
    │   ├── state/
    │   │   └── state-base.ts       // StateBase<T>
    │   ├── routing/
    │   │   ├── query-params-sync.ts
    │   │   └── route-paths.ts      // constantes de caminho
    │   ├── overlay/
    │   │   ├── modal.service.ts    // diálogos padrão (erro, sucesso, confirmação)
    │   │   └── toast.service.ts
    │   └── config/
    │       └── paginator-intl.pt-br.ts
    │
    ├── shared/                     // reaproveitável e sem estado de negócio
    │   ├── ui/
    │   │   ├── layouts/            // site-layout, app-layout (aluno), painel-layout (treinador)
    │   │   ├── navigation/         // bottom-nav, side-nav, breadcrumb, go-back-button
    │   │   ├── primitives/         // surface, page-header, details-field, stepper-input, chip…
    │   │   └── feedbacks/          // error-retry, empty-state, not-found, auth-loading, wip
    │   ├── pipes/                  // kg, rpe-faixa, dia-label, data-relativa
    │   ├── utils/
    │   └── types/
    │
    └── features/
        ├── site/                   // público: home de página única (sem login)
        ├── auth/                   // login, callback do OAuth, acesso-negado
        ├── aluno/
        │   ├── aluno.routes.ts
        │   ├── data/               // treino.repository, registro.repository, *.state
        │   ├── inicio/
        │   ├── treino-do-dia/
        │   ├── historico/
        │   ├── evolucao/
        │   └── informacoes/
        ├── treinador/
        │   ├── treinador.routes.ts
        │   ├── data/
        │   ├── alunos/
        │   ├── aluno-detalhe/
        │   ├── semana/
        │   ├── importar/
        │   └── exportar/
        └── planilha/               // TS puro, sem Angular
            ├── v2/
            │   ├── importador-v2.ts     // xlsx → ImportacaoPrevia
            │   ├── exportador-v2.ts     // dados → xlsx no layout v2
            │   ├── assinatura-v2.ts     // conferência da versão do template
            │   └── interpretadores.ts   // "80kg", "PC", "6 a 10", "4x8", RPE-data, "205x1"
            └── planilha.types.ts
```

Cada tela dentro de uma feature segue o mesmo molde:

```
treino-do-dia/
├── treino-do-dia.page.ts           // container (smart): injeta estado, orquestra
├── treino-do-dia.page.html
├── treino-do-dia.page.css
├── components/                     // apresentação (dumb)
│   ├── exercicio-card.component.ts
│   ├── serie-row.component.ts
│   └── feedback-sessao-form.component.ts
└── treino-do-dia.page.spec.ts
```

### Aliases de import (`tsconfig.json`)

```json
{
  "compilerOptions": {
    "paths": {
      "@core/*": ["./src/app/core/*"],
      "@shared/*": ["./src/app/shared/*"],
      "@features/*": ["./src/app/features/*"],
      "@env/*": ["./src/environments/*"],
      "@testing/*": ["./src/testing/*"]
    }
  }
}
```

O config de testes lê esses paths do `tsconfig.json` para nunca divergir do build.

### Regras de dependência entre pastas

```
features/*  ──►  shared/*  ──►  core/*
     │                              ▲
     └──────────────────────────────┘
features/planilha  ──►  (nada do Angular; só tipos)
```

- `core` não importa de `shared` nem de `features`.
- `shared` não importa de `features`.
- Uma feature não importa de outra (exceto `features/planilha`, que é biblioteca). O que for comum sobe para `shared` ou `core`.
- Regra verificada por lint (`eslint-plugin-boundaries` ou `import/no-restricted-paths`).

---

## 4. Camadas dentro de uma feature

```
Componente de apresentação  ◄── input() ── Container (page)  ── chama ──►  *.state.ts  ── usa ──►  *.repository.ts  ──►  Supabase
           │                                   ▲                                │
           └────────── output() ───────────────┘                                └── ErrorAdapter → AppError
```

### 4.1 Repositório (único ponto de contato com o Supabase)

```ts
@Injectable({ providedIn: 'root' })
export class SemanaRepository {
  private readonly db = inject(SUPABASE_CLIENT);

  async buscarSemanaAtual(alunoId: string): Promise<SemanaComDias> {
    const { data, error } = await this.db
      .from('semanas')
      .select('*, dias(*, exercicios_prescritos(*, series_realizadas(*)), feedback_sessao(*))')
      .eq('aluno_id', alunoId)
      .order('numero', { ascending: false })
      .limit(1)
      .single();
    if (error) throw ErrorAdapter.adapt(error);
    return mapSemana(data);
  }
}
```

- Tipos vêm de `database.types.ts` (`Tables<'semanas'>`); o repositório devolve **modelos do front** (camelCase, campos interpretados), nunca a linha crua.
- Mapeadores (`mapSemana`, `toSerieInsert`) são funções puras, ao lado do repositório, testadas isoladamente.
- Operações que precisam de transação (aplicar importação) vão para **funções RPC** no Postgres (`db.rpc('aplicar_importacao', …)`), nunca uma sequência de inserts no front.

### 4.2 Estado (`StateBase<T>`)

```ts
export interface State<T> {
  data: T | null;
  error: AppError | null;
  isLoading: boolean;
  lastUpdated: number | null;
}

export class StateBase<T> {
  private readonly _state = signal<State<T>>({ data: null, error: null, isLoading: false, lastUpdated: null });
  readonly state = this._state.asReadonly();
  readonly data = computed(() => this._state().data);
  readonly isLoading = computed(() => this._state().isLoading);
  readonly error = computed(() => this._state().error);

  async run(loader: () => Promise<T>): Promise<void> { /* loading → data | error */ }
  patch(fn: (atual: T) => T): void { /* atualização otimista */ }
}
```

- Um serviço de estado por tela ou agregado (`TreinoDoDiaState`, `AlunosState`), `providedIn: 'root'` ou no `providers` da rota quando o estado é da tela.
- Mutação bem-sucedida → `patch()` otimista ou recarga do agregado. Não existe cache HTTP genérico: o volume de dados é pequeno e o Supabase já é rápido; se um dia precisar, entra uma camada de chaves/invalidação no estado, não no repositório.
- Quando `resource()` estiver estável na versão em uso, ele pode substituir `run()` para leituras simples; o contrato público (`data`, `isLoading`, `error`) continua o mesmo.

### 4.3 Sincronização de filtros com a URL

Listas e históricos com filtro (lista de alunos, histórico por exercício, evolução por período) sincronizam o filtro aplicado com query params via `injectQueryParamsSync<T>(schema)`:

- só lê as chaves declaradas (allow-list);
- converte tipos e cai no padrão se vier lixo (nunca `NaN`);
- omite da URL os valores padrão.

---

## 5. Autenticação e papéis

- Login só com Google: `signInWithOAuth({ provider: 'google', options: { redirectTo: `${siteUrl}/auth/callback` } })`.
- `/auth/callback` mostra `la-auth-loading`, deixa o supabase-js trocar o `code` pela sessão e redireciona conforme o papel.
- `AuthFacade` expõe signals: `sessao`, `perfil`, `papel` (principal: `'treinador' | 'aluno' | null`), `ehTreinador`, `ehAluno`, `ehAdmin`, `carregando`. Uma conta pode ser treinador e aluno: o painel mostra "Minha área" e a área do aluno mostra "Painel do treinador" no menu da conta.
- Repositórios da área do aluno filtram pelo `perfil().alunoId` (o treinador que também é aluno lê pelo RLS os outros alunos). No painel, `AlunoPainel.podeAlterar` (da view `alunos_painel`) esconde as ações de alteração nos alunos de outro treinador.
- No primeiro login, o perfil é criado por trigger no banco; o vínculo com `alunos` acontece pelo e-mail cadastrado pelo treinador (ver especificação).
- Guards funcionais:
  - `authGuard` — exige sessão; senão manda para `/entrar?volta=<url>`.
  - `papelGuard('treinador')` / `papelGuard('aluno')` — sem o papel da área vai para a área do papel principal.
  - `adminGuard` — só o treinador mestre abre `/painel/treinadores`.
  - `anonGuard` — usuário logado que abre `/entrar` vai direto para sua área.
- E-mail sem convite → tela "acesso não liberado" com contato do treinador (sem expor nada do banco).

---

## 6. Rotas

```
''                         SiteLayout (público, sem login)
 ├─ ''                     Home de página única: hero, Como funciona, #contato (Faça parte)
 ├─ 'sobre'                → '/' (endereço antigo; o Conheça-nos saiu em 05/12/2026)
 └─ 'contato'              → '/#contato' (endereço antigo)
'entrar'                   Login (anonGuard)
'auth/callback'            Retorno do OAuth
'acesso-negado'
'app'                      AppLayout (authGuard + papelGuard('aluno'))
 ├─ ''                     Início (semana atual, Dia 1…N)
 ├─ 'treino/:diaId'        Treino do dia
 ├─ 'historico'            Histórico (?exercicio=&periodo=)
 ├─ 'evolucao'             Evolução (?levantamento=&periodo=)
 └─ 'informacoes'          Informações (recomendações, RPE, %, competição)
'painel'                   PainelLayout (authGuard + papelGuard('treinador'))
 ├─ ''                     → 'alunos'
 ├─ 'alunos'               Lista (?busca=&status=&responsavel=)
 ├─ 'alunos/:alunoId'      Aluno
 ├─ 'alunos/:alunoId/semanas/:semanaId'   Semana do aluno
 ├─ 'alunos/:alunoId/evolucao'            Evolução e histórico do aluno (?aba=&levantamento=&periodo=&exercicio=)
 ├─ 'alunos/:alunoId/importar'            Importar planilha
 ├─ 'exercicios'           Catálogo de exercícios (?busca=)
 ├─ 'treinadores'          Treinadores (adminGuard: só o mestre)
 └─ 'exportar'             Exportar
'**'                       NotFound
```

- Toda rota de feature é `loadChildren`/`loadComponent` (lazy).
- Parâmetros de rota chegam como `input()` do componente (`withComponentInputBinding`).
- Breadcrumb lê `data: { breadcrumb: '…' }` das rotas do painel.
- Hospedagem precisa de fallback de SPA (todas as rotas → `index.html`).

---

## 7. Erros

```ts
export type AppError = {
  code: AppErrorCode;          // 'SEM_CONEXAO' | 'NAO_AUTENTICADO' | 'SEM_PERMISSAO' | 'NAO_ENCONTRADO' | 'CONFLITO' | 'DADOS_INVALIDOS' | 'ERRO_SERVIDOR' | 'DESCONHECIDO'
  title: string;               // curto, pt-BR
  userMessage: string;         // seguro para exibir
  severity: 'error' | 'warning' | 'info';
  technicalMessage: string;    // para console/log, nunca na tela
};
```

| Origem | Sinal | `code` | Onde aparece |
| --- | --- | --- | --- |
| `fetch` falhou | `TypeError` / sem resposta | `SEM_CONEXAO` | `la-error-retry` inline; no treino do dia, fila de reenvio |
| Auth | sessão expirada / `AuthError` | `NAO_AUTENTICADO` | Volta para `/entrar` com retorno |
| Postgres RLS | `42501` | `SEM_PERMISSAO` | Diálogo de erro |
| PostgREST | `PGRST116` (0 linhas em `.single()`) | `NAO_ENCONTRADO` | `la-empty-state` / 404 da tela |
| Postgres | `23505` (único) | `CONFLITO` | Toast ou erro no formulário |
| Postgres | `23502`, `23514`, `22P02` | `DADOS_INVALIDOS` | Erro no formulário |
| PostgREST/HTTP 5xx | — | `ERRO_SERVIDOR` | `la-error-retry` ou diálogo |

- `ErrorAdapter.adapt(unknown): AppError` é a única função que conhece códigos do Supabase.
- `GlobalErrorHandler` captura o que escapou, loga `technicalMessage` e mostra toast genérico.

---

## 8. Build, desempenho e publicação

- Builder `@angular/build:application` (esbuild).
- Orçamentos: bundle inicial 500 kB aviso / 1 MB erro; CSS por componente 6 kB aviso / 10 kB erro.
- Chart.js e o leitor/gerador de xlsx (ExcelJS) só carregam nas rotas que usam (lazy + `@defer`).
- Site público: pré-renderização (SSG) das páginas `site/` quando o site existir, para SEO e prévia de link; o app logado continua SPA.
- Rodapé mostra a versão do `package.json` (ajuda a saber se o aluno está com a versão nova).
- PWA (instalar na tela inicial, offline do treino do dia) fica para depois do MVP.
