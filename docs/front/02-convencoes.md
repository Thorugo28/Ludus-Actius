# 02 — Convenções, padrões e regras

---

## 1. Componente padrão

```ts
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { SurfaceComponent } from '@shared/ui/primitives/surface/surface.component';

@Component({
  selector: 'la-exercicio-card',
  imports: [SurfaceComponent],
  templateUrl: './exercicio-card.component.html',
  styleUrl: './exercicio-card.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExercicioCardComponent {
  // 1. inject() (só em containers e serviços; dumb normalmente não injeta nada)
  // 2. inputs / outputs / models
  readonly exercicio = input.required<ExercicioPrescrito>();
  readonly desabilitado = input(false);
  readonly serieAlterada = output<SerieAlterada>();

  // 3. derivados
  readonly temRpe = computed(() => this.exercicio().rpeMin !== null);

  // 4. handlers (protected, usados só pelo template)
  protected onSerie(evento: SerieAlterada): void {
    this.serieAlterada.emit(evento);
  }
}
```

(`standalone: true` é padrão nas versões atuais e não precisa ser escrito.)

### Proibido

- ❌ `NgModule`
- ❌ `@Input()`, `@Output()`, `@ViewChild()`, `@ContentChild()`, `@HostBinding/@HostListener` → `input()`, `output()`, `viewChild()`, `contentChild()`, `host: {}`
- ❌ Injeção por construtor → `inject()`
- ❌ `*ngIf`, `*ngFor`, `*ngSwitch`, `ngClass`/`ngStyle` → `@if`, `@for (…; track …)`, `@switch`, `[class.x]`, `[style.x]`
- ❌ Omitir `ChangeDetectionStrategy.OnPush`
- ❌ `subscribe()` em componente sem `takeUntilDestroyed()`; preferir `toSignal()`
- ❌ Importar `@supabase/supabase-js` fora de `core/supabase` e dos `*.repository.ts`
- ❌ `any`. Use `unknown` + estreitamento
- ❌ Hex, px avulso, `font-family` fora dos tokens no CSS de componente
- ❌ `::ng-deep` em CSS de componente (ajustes de Material vão em `styles/material-overrides.scss`)

---

## 2. Smart × dumb

| | Container (`*.page.ts` ou `containers/`) | Apresentação (`components/`) |
| --- | --- | --- |
| Injeta | Estado, repositório via estado, router, `ModalService` | Nada (no máximo serviços puros de UI) |
| Comunica | Passa signals para baixo, ouve outputs | Só `input()` / `output()` / `model()` |
| Testa | Com estado/repositório falso | Isolado, só com inputs |
| Reusa | Raramente | Sempre que possível |

---

## 3. Nomes

| Coisa | Padrão | Exemplo |
| --- | --- | --- |
| Domínio | Português, igual ao banco | `aluno`, `semana`, `exercicioPrescrito`, `serieRealizada`, `feedbackSessao` |
| Sufixos técnicos | Inglês, padrão Angular | `Component`, `Service`, `Repository`, `State`, `Guard`, `Pipe` |
| Página roteada | `*.page.ts` / classe `*Page` | `TreinoDoDiaPage` |
| Seletor | prefixo `la-`, kebab-case | `la-serie-row` |
| Arquivos | kebab-case | `treino-do-dia.page.ts`, `semana.repository.ts` |
| Signals | substantivo; booleanos com `is/tem/pode` | `semana`, `isLoading`, `temFeedback`, `podeEditar` |
| Outputs | evento no passado ou intenção | `serieAlterada`, `salvar`, `cancelar` |
| Handlers | `on` + evento | `onSalvar()` |
| Rotas | português, kebab-case | `/app/treino/:diaId`, `/painel/alunos` |
| Modelos do front | camelCase; linhas do banco ficam no repositório | `cargaKg`, `cargaTexto`, `rpeMin` |
| Constantes | `UPPER_SNAKE_CASE` | `ROTAS`, `LIMITE_SERIES_PLANILHA = 5` |

Campos de texto livre da planilha têm sempre o par **valor interpretado + texto original** (`cargaKg` + `cargaTexto`). A tela mostra o texto original quando o número é nulo ("PC", "ktb amarelo").

---

## 4. Estado

- Estado de tela em `*.state.ts` com `StateBase<T>` (ver `01-arquitetura.md` §4.2).
- Estado local efêmero (aba aberta, painel expandido) fica no próprio componente com `signal()`.
- Nada de `BehaviorSubject` para estado.
- Derivações sempre com `computed()`; `effect()` só para efeitos colaterais externos (salvar rascunho, foco), nunca para copiar signal em signal (use `linkedSignal()`).
- Atualização otimista no registro do aluno: atualiza o signal, chama o repositório, desfaz e avisa se falhar.

---

## 5. Formulários

- Reactive Forms tipados (`FormBuilder.nonNullable`) enquanto Signal Forms não estiver estável na versão em uso; reavaliar a cada atualização do Angular.
- Validação espelha as constraints do banco (ex.: satisfação 1–5). O banco continua sendo a validação final.
- Mensagens de erro em pt-BR, abaixo do campo (`mat-error`), com `subscriptSizing: 'dynamic'`.
- Campos numéricos de treino usam `inputmode="decimal"` e aceitam vírgula ("157,5").
- Inputs com fonte ≥ 16 px (evita zoom automático no iOS).
- Registro do aluno salva sozinho (autosave com debounce de ~800 ms por série) e mostra estado: salvando / salvo / falhou, tentar de novo.

---

## 6. Acesso a dados (Supabase)

- Um repositório por agregado: `AlunoRepository`, `SemanaRepository`, `RegistroRepository`, `FeedbackRepository`, `EvolucaoRepository`, `ImportacaoRepository`.
- `select` explícito com as colunas usadas; nada de `select('*')` em lista grande.
- Toda chamada checa `error` e lança `ErrorAdapter.adapt(error)`.
- Escrita multi-tabela = função RPC no banco (transação). O front nunca faz "insert A, depois insert B" esperando consistência.
- Tipos do banco são gerados; se o tipo não bate, regenere, não faça cast.
- Realtime só se aparecer necessidade concreta (ex.: treinador acompanhando registro ao vivo); não faz parte do MVP.

---

## 7. Planilha (import/export)

- Código em `features/planilha/v2/`, TS puro, sem Angular nem Supabase. Entrada: `ArrayBuffer`; saída: objetos tipados (`ImportacaoPrevia`) ou `Blob`.
- Âncoras por rótulo, nunca por linha fixa (ver especificação).
- Cada regra de interpretação ("80kg", "PC", "6 a 10", "4x8", RPE virado data, "205x1") é uma função pura com teste próprio, usando os casos reais da especificação.
- Fixtures: cópias anonimizadas das planilhas de teste em `src/testing/fixtures/planilha-v2/`.
- Biblioteca xlsx (ExcelJS) carregada sob demanda, só nas telas de importar/exportar.

---

## 8. Testes

| Tipo | Ferramenta | O que cobre |
| --- | --- | --- |
| Unitário | Vitest + Angular TestBed | Serviços, estado, mapeadores, pipes, guards, interpretadores da planilha |
| Componente | Vitest + Testing Library Angular | Dumb pelos inputs/outputs; containers com estado falso |
| E2E | Playwright | Login (sessão injetada), treino do dia no viewport de celular, importação com fixture |
| Banco | pgTAP / testes SQL do Supabase CLI | Políticas RLS (aluno não lê aluno, aluno não escreve prescrição) |

- Piso de cobertura: **70%** em linhas, branches, funções e statements. `features/planilha/`: **95%**.
- Supabase nunca é chamado de verdade em teste unitário: use `provideSupabaseFake()` de `@testing/supabase-fake`.
- Dados de teste por fábricas (`makeSemana({ … })`), não JSON copiado em cada spec.
- Teste descreve comportamento em pt-BR: `it('marca a série como salva depois do autosave')`.
- Scripts: `npm test`, `npm run test:coverage`, `npm run test:ci` (uma passada, com cobertura).

---

## 9. Faça / não faça

| Tema | Faça ✅ | Não faça ❌ |
| --- | --- | --- |
| Componentes | Standalone + OnPush + signals | NgModule, decorators legados |
| Estado | `StateBase<T>`, `computed()`, `linkedSignal()` | `BehaviorSubject`, `effect()` copiando estado |
| Dados | Repositório + tipos gerados + RPC para transação | Supabase no componente, inserts em sequência |
| Segurança | RLS no banco; chave pública no front | Confiar em guard; `service_role` no front |
| Estilo | `var(--token)`, `la-surface` para cartões | Hex/px avulsos, `.card` com sombra inventada |
| Tipografia | Fontes dos tokens; `tabular-nums` em cargas e reps | Fonte importada fora de `index.html`/tokens |
| Mobile | Alvo de toque ≥ 44 px, uma coluna, ação principal ao alcance do polegar | Tabela larga no celular, hover como única pista |
| Erros | `ErrorAdapter` → mensagem pt-BR | `alert()`, mensagem técnica na tela |
| Planilha | Âncora por rótulo, função pura por regra | Linha fixa, lógica de parse dentro de componente |

---

## 10. Git e PRs

- Branch a partir de `main`: `feat/…`, `fix/…`, `docs/…`, `chore/…`.
- Commits no padrão Conventional Commits, em português: `feat(aluno): autosave das séries no treino do dia`.
- PR pequeno, com print ou vídeo curto quando mexe em tela (sempre no viewport de celular para telas do aluno).

### Checklist de PR

1. Componentes novos são OnPush, usam `input()/output()` e controle de fluxo nativo.
2. Nenhum acesso ao Supabase fora de repositório.
3. Nenhum hex/px avulso; CSS do componente dentro do orçamento.
4. Erros passam pelo `ErrorAdapter`; estados de carregando, vazio e erro estão na tela.
5. Tela do aluno conferida em 360 × 740.
6. Testes novos; cobertura ≥ 70% (planilha ≥ 95%).
7. Se mudou o banco: migração + política RLS + tipos regenerados no mesmo PR.
8. Nenhum segredo, e-mail real ou dado de aluno em fixture.
