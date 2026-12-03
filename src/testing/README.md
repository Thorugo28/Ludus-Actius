# src/testing

Fakes e fábricas para testes (docs/front/02-convencoes.md §8).

- `auth-fake.ts`: `AuthFacade` controlável (`provideAuthFake('aluno')`).
- `factories/treino.factories.ts`: `makeDia()`, `makeSemanaAtual()`, `makeExercicioDoDia()`…
- `supabase-fake.ts`: cliente Supabase falso entra na etapa 3.

Os dados falsos que o app usa ao rodar (etapa 2) ficam em
`features/aluno/data/mock/`, porque a regra de fronteiras não deixa uma feature
importar de `src/testing`.
