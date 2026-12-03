# 04 — Fluxos de ponta a ponta

Como as camadas do front conversam com o Supabase nos fluxos principais. Regras de negócio (o que importa, o que sobrescreve) estão na especificação; aqui está o "como" no front.

---

## 1. Login com Google

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuário
    participant NG as Angular (AuthFacade)
    participant SA as Supabase Auth
    participant G as Google
    participant DB as Postgres (RLS)

    U->>NG: Abre /app ou /painel sem sessão
    NG->>NG: authGuard → /entrar?volta=/app
    U->>NG: Clica "Entrar com Google"
    NG->>SA: signInWithOAuth({ provider: 'google', redirectTo: /auth/callback })
    SA->>G: Redireciona para consentimento
    G-->>SA: Retorna autorização
    SA-->>NG: Redireciona para /auth/callback?code=…
    NG->>SA: supabase-js troca o code pela sessão (PKCE)
    SA-->>NG: Sessão (access + refresh token, guardados pelo supabase-js)
    NG->>DB: select perfil (papel) do usuário logado
    alt papel = treinador
        NG->>U: /painel/alunos
    else papel = aluno (vinculado pelo e-mail)
        NG->>U: /app (ou a URL de "volta")
    else sem convite
        NG->>U: /acesso-negado
    end
```

- Criação do perfil e vínculo com `alunos` por e-mail acontecem no banco (trigger), não no front.
- `onAuthStateChange` mantém os signals da `AuthFacade` atualizados (refresh de token, logout em outra aba).
- Logout: `signOut()` → limpa estados das features → `/`.

---

## 2. Treino do dia (aluno, celular)

```mermaid
sequenceDiagram
    autonumber
    actor A as Aluno
    participant P as TreinoDoDiaPage (container)
    participant S as TreinoDoDiaState
    participant R as RegistroRepository
    participant DB as Supabase

    A->>P: Abre /app/treino/:diaId
    P->>S: carregar(diaId)
    S->>R: buscarDia(diaId) (prescrição + séries + feedback)
    R->>DB: select dias … exercicios_prescritos … series_realizadas … feedback_sessao
    DB-->>R: linhas (RLS: só dias do próprio aluno)
    R-->>S: DiaDeTreino (modelo do front)
    S-->>P: signals: dia, exercicios, isLoading, error

    A->>P: Ajusta carga/reps da série 2
    P->>S: alterarSerie(exId, 2, { cargaKg, reps })
    S->>S: patch otimista + marca "salvando"
    Note over S: debounce ~800 ms por série
    S->>R: salvarSerie(…) (upsert por exercicio_prescrito_id + numero_serie)
    alt ok
        R-->>S: série salva → marca "salvo"
    else sem conexão
        R-->>S: AppError SEM_CONEXAO → marca "pendente", entra na fila de reenvio
        S->>S: tenta de novo ao voltar a conexão (evento online) ou no botão
    end

    A->>P: Responde as 4 perguntas + texto
    P->>S: enviarFeedback(…)
    S->>R: upsert feedback_sessao (dia_id único)
    R-->>S: ok → toast "Feedback enviado"
```

- A fila de reenvio é em memória + `localStorage` (para sobreviver a recarregar a página na academia). Offline completo (PWA) fica para depois.
- "Exercício não feito" é uma marcação no registro, não exclusão.
- Série extra (6ª, 7ª, 8ª): botão "+ série" cria a linha no portal.

---

## 3. Importação da planilha (treinador)

```mermaid
sequenceDiagram
    autonumber
    actor T as Treinador
    participant P as ImportarPage
    participant I as importador-v2 (TS puro, lazy)
    participant S as ImportacaoState
    participant R as ImportacaoRepository
    participant DB as Supabase

    T->>P: Escolhe aluno e envia .xlsx
    P->>I: lerPlanilha(arrayBuffer)
    I->>I: confere assinatura v2 (C2, U2, cabeçalhos dos dias)
    alt assinatura não bate
        I-->>P: erro com a célula que mudou
    end
    I->>I: localiza blocos por rótulo, interpreta valores
    I-->>P: ImportacaoPrevia (semanas, dias, exercícios, avisos)
    P->>S: comparar com o que já existe
    S->>R: buscar semanas existentes do aluno
    R-->>S: dados atuais
    S-->>P: prévia com criado / alterado / ignorado / conflito
    T->>P: Revisa e confirma
    P->>S: aplicar()
    S->>R: rpc('aplicar_importacao', { aluno_id, previa })
    R->>DB: transação única (regras de reimportação no banco)
    DB-->>R: relatório
    R-->>S: ok
    S-->>P: relatório final
```

- O parser nunca grava nada; ele só produz a prévia. Quem grava é a RPC, numa transação.
- As regras "portal vence a planilha" e "registro do aluno nunca é apagado" são aplicadas na RPC, e reforçadas pela prévia na tela.
- O arquivo bruto lido (JSON) vai junto para auditoria em `importacoes`.

---

## 4. Exportação

1. Treinador escolhe aluno e semanas em `/painel/exportar`.
2. `ExportacaoState` busca os dados pelo repositório (prescrição + registro + feedback + referências).
3. `exportador-v2` (lazy) monta o .xlsx no layout v2 e devolve um `Blob`.
4. O navegador baixa o arquivo (`nome-do-aluno_semanas-1-3.xlsx`). Nada passa por servidor.

---

## 5. Gestão de alunos (treinador)

- `/painel/alunos?busca=&status=ativos`: filtro sincronizado com a URL (`injectQueryParamsSync`).
- Lista mostra último treino registrado, semanas sem feedback e alerta de incômodo = Sim.
- "Novo aluno" abre diálogo `md`: nome + e-mail Google. Insert em `alunos`; o vínculo acontece no primeiro login do aluno.
- Desativar pede confirmação (`confirmar({ tipo: 'padrao' })`); aluno desativado continua vendo o histórico e deixa de receber semanas.

---

## 6. Evolução

- `EvolucaoRepository` busca `marcas_1rm` e séries dos levantamentos base no período.
- O cálculo de E1RM estimado fica numa função pura em `shared/utils/e1rm.ts`, com a fórmula que o Miguel escolher (dúvida 11 da especificação).
- Gráfico carregado com `@defer (on viewport)`; resumo textual acima do gráfico.
