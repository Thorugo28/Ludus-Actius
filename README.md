# Portal Ludus Actius

Portal da consultoria Ludus Actius: site público, app do aluno (celular) e painel do treinador.
Angular 22 (standalone, signals, zoneless) + Angular Material 3. Supabase entra na etapa 3.

Antes de mexer em qualquer coisa, leia o [CLAUDE.md](CLAUDE.md) e os documentos de [`docs/front/`](docs/front).

## Começar

```bash
npm install
npm start            # http://localhost:4200
```

Nesta etapa o login é de demonstração: em `/entrar`, escolha "Sou aluno" ou "Sou treinador".

## Comandos

| Comando | Uso |
| --- | --- |
| `npm start` | Dev server |
| `npm run build` | Build de produção |
| `npm test` | Testes unitários (Vitest) |
| `npm run test:coverage` | Cobertura (piso de 70%) |
| `npm run e2e` | Playwright (celular e desktop); `PW_CHANNEL=chrome` usa o Chrome instalado |
| `npm run lint` | ESLint + Stylelint + Prettier |
| `npm run format` | Formata o código |

## Rotas

| Rota | Layout | Acesso |
| --- | --- | --- |
| `/`, `/sobre`, `/contato` | Site público | Livre |
| `/entrar`, `/auth/callback`, `/acesso-negado` | Tela solta | Livre |
| `/app/…` | App do aluno (barra inferior) | Aluno |
| `/painel/…` | Painel do treinador (navegação lateral) | Treinador |

Roadmap completo em [`docs/roadmap.md`](docs/roadmap.md).
