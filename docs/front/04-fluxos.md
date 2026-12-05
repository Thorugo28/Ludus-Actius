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
- A comparação com o que já existe (criado / alterado / conflito) é feita pela própria RPC com `p_simular = true`: ela faz tudo e desfaz no fim. Assim a prévia e a gravação usam a mesma regra. O front refaz a simulação a cada mudança de escolha (semanas, publicar, ciclo).
- Conflito = linha com registro do aluno que mudou de exercício ou sumiu da planilha. Sem a confirmação na prévia, a RPC recusa (`hint = CONFLITO_IMPORTACAO`). Confirmado, a linha antiga vai para o fim do dia com os registros.
- As regras "portal vence a planilha" e "registro do aluno nunca é apagado" são aplicadas na RPC, e reforçadas pela prévia na tela.
- O arquivo bruto lido (JSON) vai junto para auditoria em `importacoes`.

---

## 4. Exportação

1. Treinador escolhe aluno, ciclo e semanas em `/painel/exportar` (aceita `?aluno=&ciclo=&semanas=id,id`, usado pelos links da tela do aluno e da semana).
2. `ExportacaoState` busca os dados pelo `AcompanhamentoRepository` (prescrição + registro + feedback + objetivos + recomendações) e `exportacao.mapper` monta a `PlanilhaExportacao`.
3. `exportarPlanilhaV2` (TS puro) gera o `LivroExportacao` no layout v2: uma aba "Planilha N" por semana, "Informaçoes Relevantes" e "Planos de Competição". Séries da 6ª em diante vão para os Comentários do dia, depois do marcador `Séries extras (registradas no portal):`, que o importador remove ao reimportar. Dia 8+ gera aviso.
4. `escrever-xlsx` (ExcelJS sob demanda) escreve o arquivo e o navegador baixa (`nome-do-aluno_semanas-1-3.xlsx`). Nada passa por servidor. O round-trip exportar → importar está coberto em `exportador-v2.spec.ts`.
5. **Cara da planilha original:** `escrever-xlsx` usa a planilha modelo em branco do Miguel (`public/modelos/planilha-v2-modelo.xlsx`, baixada sob demanda por `carregarModeloV2()`) como molde: cada linha da aba semanal copia estilo e altura de uma linha do bloco "Segunda" do modelo (`MOLDE` em `exportador-v2.ts`), e a logo é encaixada na área mesclada onde está. "Informaçoes Relevantes" e "Planos de Competição" são as abas do modelo inteiras (fórmulas, mesclas, validações e a tabela de intensidade), só com os dados do treinador/aluno escritos por cima. Sem o modelo (falha no download), o exportador cai no layout desenhado em código.
   - O modelo é sanitizado: sem nome nem CREF de treinador. O campo Treinador vem da conta logada; CREF fica em branco.
   - Mudou o modelo do Miguel? Substituir o arquivo, conferir `MOLDE` (linhas 15 a 23) e rodar `exportador-v2.spec.ts`.

---

## 5. Gestão de alunos (treinador)

- `/painel/alunos?busca=&status=ativos`: filtro sincronizado com a URL (`injectQueryParamsSync`). Status: `ativos` (inclui convite pendente), `pendentes`, `desativados`, `todos`; ativos com alerta vêm primeiro.
- A lista lê a view `alunos_painel` (security_invoker, respeita o RLS): último treino registrado no portal (importação não conta), semanas sem feedback (publicadas há 7+ dias, sem feedback, depois da última que teve), incômodo = Sim nos últimos 14 dias e a última semana publicada.
- "Novo aluno" abre diálogo `md` (`AlunoFormDialogComponent`, também usado em "Editar dados"): nome + e-mail Google + categoria, peso e observações. Insert em `alunos`; e-mail repetido vira `CONFLITO`/`EMAIL_REPETIDO`. O vínculo acontece no primeiro login do aluno; a tela do aluno copia a mensagem de convite.
- Desativar/reativar pede confirmação (`confirmar({ tipo: 'padrao' })`); aluno desativado continua vendo o histórico e não recebe semanas (o banco recusa publicar com `ALUNO_INATIVO`).
- `/painel/alunos/:id`: situação, dados, E1RM atual, alertas, ciclos e semanas (com Exportar ciclo) e últimos feedbacks.
- `/painel/alunos/:id/semanas/:semanaId`: prescrição e registro lado a lado por dia, feedback do aluno, comentário do treinador (salvo por dia), ajuste da prescrição por exercício (diálogo), adicionar exercício no fim do dia e remover exercício sem registro (só em dia ainda não concluído, ou seja, sem feedback; reordenar fica para depois) e publicar / voltar para rascunho.

---

## 6. Evolução

- `EvolucaoRepository` (`shared/evolucao/`) busca as semanas com séries registradas e as `marcas_1rm` do aluno; o aluno passa `null` (o RLS limita), o painel passa o `alunoId`. Histórico e Evolução filtram o período no front (`?periodo=4s|3m|6m|1a|tudo`).
- Histórico (`?exercicio=&periodo=`): lista de exercícios com registro; escolhido um, cada vez que foi feito (prescrito × séries, melhor série, E1RM estimado como referência). Grupo = item do catálogo (`cat:<id>`) ou o nome normalizado (`nome:<nome>`).
- Evolução (`?levantamento=&periodo=`): E1RM atual, resumo em texto, gráfico (Chart.js com `@defer (on viewport)`) e marcas do treinador. Prioridade: marca `manual` (treinador "de cabeça") > cabeçalho da planilha; sem nenhuma, mostra o último estimado com o selo "estimado".
- Estimado das séries: só do item do catálogo marcado como levantamento base, com o RPE prescrito (meio da faixa) e a tabela de `shared/utils/e1rm.ts` (RTS, provisória; dúvida 11). Trocar a fórmula = mexer só nesse arquivo.
- Painel `/painel/alunos/:id/evolucao`: abas Evolução/Histórico (`?aba=`), formulário "Informar E1RM" (kg, data até hoje, observação) e apagar marca manual com confirmação.
- Catálogo `/painel/exercicios` (`?busca=`): junta nomes (RPC `juntar_exercicios`), separa um apelido e escolhe o exercício que representa agachamento/supino/terra (um por levantamento). O banco religa as prescrições por trigger.
