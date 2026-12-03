# Especificação: planilha v2 e modelo de dados — Ludus Actius

Dec 3, 2026 · @Victor Hugo

## Resumo e premissas

A planilha v2 tem um layout estável o bastante para importar com segurança, desde que o importador localize os blocos por rótulos ("Segunda", "Exercícios", "Satisfação geral…") e não por linhas fixas: na planilha preenchida cada dia tem um número diferente de exercícios (de 2 a 8), enquanto a em branco tem 4 por dia.

Premissas já decididas:

- O Supabase é a fonte da verdade. A planilha serve só para importar o que o treinador prescreve e exportar o que o aluno registrou.
- O layout v2 é fixo. Mudanças serão avisadas com antecedência, e o importador fica isolado e marcado com a versão do template.
- Uma planilha por aluno, com uma aba por semana ("Planilha 1…5"; no arquivo de teste elas se chamam "Planilha Semana 0" e "Planilha Semana 1").
- As abas Informações Relevantes e Planos de Competição são mantidas pelo treinador ali mesmo, sem reenvio de planilha. Prints virão depois.
- O aluno não é notificado quando o treino muda. O treino só fica disponível no portal.
- O aluno registra tudo (cargas, repetições, feedback), menos o vídeo de execução, que segue no WhatsApp. Upload de vídeo fica para uma versão futura.
- O aluno precisa ver histórico e evolução.
- Acesso, site público, domínio, nome, LGPD e prioridades ficam para depois.

Arquivos analisados: "TESTE de Planilha de treinamento v2 - Ludus Actius" (em branco, 3 abas) e a versão "- MIGUEL" (preenchida, 4 abas, aluno Miguel Pita, semanas 0 e 1).

## Abas semanais (Planilha 1…5)

Cada aba semanal tem um cabeçalho fixo (linhas 2 a 13) e sete blocos de dia (Segunda a Domingo) empilhados, cada um com tamanho variável. Endereços abaixo são da planilha preenchida; no cabeçalho eles valem para as duas.

### Cabeçalho (fixo)

| Célula do valor | Rótulo | Exemplo preenchido | Vai para |
| --- | --- | --- | --- |
| A1:B13 | Logo (imagem) | Ludus Actius MMXIV | ignorado |
| C2 | Título | "Ludus Actius - Preparação física" | assinatura do template |
| E3 | Treinador | Guilherme Gortz | informativo, sem validação |
| E4 | CREF | 073937-G/RJ | informativo, sem validação |
| E7 | Nome | Miguel Pita | conferência com o aluno escolhido |
| E8 | Categoria | 83kg | `alunos.categoria` |
| E9 | E1RM Agachamento | 205x1 (texto: carga x reps) | `marcas_1rm` (agachamento) |
| E10 | E1RM Supino | 157,5x1 (vírgula decimal) | `marcas_1rm` (supino) |
| E11 | E1RM L. Terra | 220x1 | `marcas_1rm` (terra) |
| E12 | Data | 2026-11-23 (igual nas duas semanas) | `semanas.data_inicio` |
| E13 | Período | vazio | `semanas.periodo` |
| J3:S13 (mesclado) | Objetivos do ciclo | vazio | `ciclos.objetivos` |
| U3:AB11 | Escala de RPE (10 a 1-4) | texto fixo | ignorado (conteúdo estático do portal) |

### Bloco de dia (repetido 7 vezes, posição variável)

Na planilha preenchida os blocos começam nas linhas 15, 26, 38, 49, 62, 72 e 81. Na em branco, em 15, 24, 33, 42, 51, 60 e 69 (4 exercícios cada). `L` = linha do nome do dia.

| Linha | Coluna | Conteúdo | Vai para |
| --- | --- | --- | --- |
| L | B (mesclado B:S) | Nome do dia: Segunda … Domingo (só rótulo; vira Dia 1…7) | `dias.numero` |
| L | U:X | "Comentários" (rótulo) | — |
| L | Z:AB | "Feedback do aluno" (rótulo) | — |
| L+1 | B…S | Cabeçalho: Exercícios, Séries, Repetições, Peso, Série 1…5, Equipamento, RPE, Vídeo, Tempo de Intervalo | âncora do importador |
| L+2 | F…O | Subcabeçalho "Peso / nº Reps" para cada série | âncora do importador |
| L+3 até F-1 | — | Uma linha por exercício (tabela abaixo) | `exercicios_prescritos` + `series_realizadas` |
| F | B, D, H, P | Rótulos das 4 perguntas de feedback | âncora ("Satisfação geral…") |
| F | C | Satisfação geral (lista 1 a 5) | `feedback_sessao.satisfacao` |
| F | F (F:G) | Grau de dificuldade (lista 1 a 5) | `feedback_sessao.dificuldade` |
| F | N (N:O) | Sentiu incômodo/mal-estar? (Sim/Não) | `feedback_sessao.incomodo` |
| F | S | Dinâmica e ritmo se encaixam na rotina? (Sim/Não) | `feedback_sessao.ritmo_ok` |
| L+1 até F | U:X (mesclado) | Comentários do treinador | `dias.comentario_treinador` |
| L+1 até F | Z:AB (mesclado) | Feedback do aluno (texto livre) | `feedback_sessao.texto` |

### Linha de exercício

| Coluna | Campo | Valores vistos | Vai para |
| --- | --- | --- | --- |
| B | Exercício | "Agachamento", "Supino Comp TNG " (espaço no fim), "Cardio", "DESCANSO" | `exercicio_id` + `nome_original` |
| C | Séries | 3, "4x8", "3x10", "3 idas e 2 voltas" | `series_qtd` + `series_texto` |
| D | Repetições | 8, "6 a 10", "8 a 10", "15seg" | `reps_min`, `reps_max`, `reps_texto` |
| E | Peso (prescrito) | 165, "80kg", "PC", "ktb amarelo", "50/50/75", "bola de 6kg", vazio | `carga_kg` + `carga_texto` |
| F/G | Série 1: peso / nº reps | 140 / 7, "PC" / 8, "VG" / 10, "ktb amarelo" / 10 | `series_realizadas` (série 1) |
| H/I | Série 2: peso / nº reps | idem | série 2 |
| J/K | Série 3: peso / nº reps | idem | série 3 |
| L/M | Série 4: peso / nº reps | idem | série 4 |
| N/O | Série 5: peso / nº reps | idem | série 5 |
| P | Equipamento | sempre vazio nos arquivos | `equipamento` |
| Q | RPE (alvo) | 6, 7, e faixas que o Sheets virou data (06/07 = "6-7", 07/08 = "7-8") | `rpe_min`, `rpe_max` |
| R | Vídeo | sempre vazio | `video_url` (a confirmar) |
| S | Tempo de intervalo | sempre vazio | `intervalo_texto` |

Observações do arquivo preenchido:

- As colunas de série misturam número e texto ("PC" = peso corporal, "VG" e "ktb amarelo" = cor do kettlebell). O modelo guarda os dois.
- Domingo vem como 4 linhas "DESCANSO". Isso vira um dia de descanso, sem exercícios.
- "Cardio" aparece só com o nome, sem séries nem carga.
- Há feedback em texto em dias com as perguntas de 1 a 5 em branco (Quinta e Sexta da semana 0).
- A coluna E às vezes repete a carga feita (semana 1, Agachamento 175 = Série 1 175). É preciso confirmar se E é sempre prescrição.
- A Data (E12) é a mesma nas duas abas, então não dá para confiar nela como início da semana.

## Abas de referência

As duas abas estão idênticas na planilha em branco e na preenchida: nenhum dado do aluno foi preenchido nelas. Como o treinador as atualiza só na planilha, a proposta para a v1 é importá-las como conteúdo de leitura para o aluno, sem registro do aluno.

### Informações Relevantes

| Faixa | Conteúdo | Exemplo | Vai para |
| --- | --- | --- | --- |
| A1:D14 | Logo | imagem | ignorado |
| E2, F3, F4 | Título "Ludus Actius - Powerlifting", treinador, CREF | texto | conferência |
| F7…F14 (rótulos em E) | Nome, Categoria, Peso, Agachamento, Supino, L. Terra, Data, Período | vazio | `alunos` e `marcas_1rm` (se vier preenchido) |
| H2:O15 | Tabela de % por levantamento: colunas Agachamento/Supino/L. Terra (kg, vazias) ao lado de % (100% a 50%, 14 linhas) | % fixos | calculado no portal a partir do E1RM |
| B17, B18:O45 | Recomendações: 7 itens de texto | "1- Respeite o peso ou o RPE proposto…" | `conteudo_referencia` (texto) |
| Q2:W28 | Imagem "Relative Intensity Chart" (% por reps e esforço) | imagem | conteúdo estático do portal |
| Q29:U38 | Escala de RPE | 10 a "1 - 4" | conteúdo estático do portal |
| Y2:AJ5 | Macrociclo (8 Semanas): meses Novembro, Dezembro e um terceiro sem nome; 12 colunas "Semana 1…4"; fase "Transição" em Y5:AB5 | parcial | `ciclos` (fases por semana) |
| Y8 | "Frequência - Setembro" | título | — |
| Y9:AJ13 | Volume semanal Semana 1…4: Movimento (Agacho, Supino, Terra), Freq/Semana, Séries/semana | vazio | `volume_planejado` |
| Y14:AA24 | Volume semanal por grupamento: 9 músculos (Peito, Ombro, Tríceps, Dorsal, Trapézio/Romboide, Bíceps, Quadríceps, Posterior de coxa, Glúteo), Freq/Semana, Séries/semana | vazio | `volume_planejado` |
| AB26, AB27:AJ43 | Objetivo do ciclo (caixa de texto) | vazio | `ciclos.objetivos` |

### Planos de Competição

Esta aba usa fórmulas: as pedidas e o aquecimento são calculados a partir do E1RM em E9:E11, arredondados para baixo em múltiplos de 2,5 kg. No portal isso vira um cálculo, não um dado importado.

| Faixa | Conteúdo | Regra | Vai para |
| --- | --- | --- | --- |
| C2:E13 | Cabeçalho do aluno (como nas abas semanais) + Evento (E13) | E9:E11 = E1RM | `competicoes` (nome, data) |
| B17 | Orientação: "Antes de pegar na barra faça a rotina de preparação…" | texto | `competicoes.observacoes` |
| B19:E26 | Agachamento: 5 aquecimentos de 1 rep a 60/70/80/90/95% da 1ª pedida (A), depois 1ª Pedida A, B, C | `FLOOR(% × pedida, 2,5)` | calculado |
| B27:E34 | Supino: mesma estrutura | idem | calculado |
| B35:E42 | Levantamento terra: mesma estrutura | idem | calculado |
| H15 | Comentários | vazio | `competicoes.comentarios` |
| L25:R29 | Estimativa de pedidas, Dia Ruim: 1ª/2ª/3ª = 87/92/97% do E1RM | `FLOOR(% × E1RM, 2,5)` | `competicao_pedidas` |
| L31:R35 | Dia Ideal: 90/95/100% | idem | `competicao_pedidas` |
| L37:R41 | Dia Excelente: 92/97/102% | idem | `competicao_pedidas` |
| L2:P6 | Resultados do evento: 1º, 2º, 3º × Agachamento, Supino, L. Terra, Total | vazio | `competicao_resultados` |
| L8:M12 | Objetivos para o evento (1º a 4º) | vazio | `competicoes.objetivos` |
| L14:L23 | Melhores marcas: Treino e Competição por levantamento | vazio | `marcas_1rm` (origem treino ou competição) |

As fórmulas esperam um número em E9:E11, mas nas abas semanais o E1RM é texto ("205x1"). O portal resolve isso guardando carga e reps separados.

## Modelo de dados proposto

O núcleo é uma hierarquia aluno → ciclo → semana → dia → exercício prescrito → série realizada, com o feedback pendurado no dia. Todo campo que na planilha aceita texto livre ganha duas colunas: o valor numérico interpretado (para gráficos) e o texto original (para não perder "PC", "ktb amarelo", "6 a 10").

*(Diagrama do modelo de dados: ver o documento online — https://claude.ai/artifact/LbZX9NR6H9PcrhVbxNoG53)*

A planilha alimenta a coluna da esquerda até `exercicios_prescritos`; o aluno escreve só nas duas caixas destacadas.

### Pessoas e acesso

| Tabela | Campos principais | Observações |
| --- | --- | --- |
| `perfis` | id (= auth.users), nome, email, papel (treinador \| aluno), criado\_em | Criado no primeiro login Google |
| `alunos` | id, perfil\_id (nulo até o 1º login), treinador\_id, nome, email\_convite, categoria, peso\_corporal, ativo, observacoes | O treinador cadastra pelo e-mail; o vínculo acontece no login |

### Planejamento (vem da planilha)

| Tabela | Campos principais | Observações |
| --- | --- | --- |
| `ciclos` | id, aluno\_id, nome, objetivos, fase, data\_inicio, data\_fim | "Objetivos do ciclo" e Macrociclo |
| `semanas` | id, aluno\_id, ciclo\_id, numero, rotulo\_aba, data\_inicio, periodo, publicada\_em, importacao\_id | Uma por aba semanal |
| `dias` | id, semana\_id, numero (Dia 1…7, sem dia da semana fixo), descanso (bool), comentario\_treinador, feito\_em (data em que o aluno treinou) | Segunda = Dia 1 … Domingo = Dia 7; bloco "DESCANSO" vira descanso = true e não aparece como dia de treino |
| `exercicios` | id, nome, nome\_normalizado, apelidos\[\], levantamento\_base (agachamento \| supino \| terra \| nulo) | Catálogo para histórico por exercício |
| `exercicios_prescritos` | id, dia\_id, posicao, exercicio\_id, nome\_original, series\_qtd, series\_texto, reps\_min, reps\_max, reps\_texto, carga\_kg, carga\_texto, rpe\_min, rpe\_max, equipamento, video\_url, intervalo\_texto | Uma linha da planilha |

### Registro do aluno (nasce no portal)

| Tabela | Campos principais | Observações |
| --- | --- | --- |
| `series_realizadas` | id, exercicio\_prescrito\_id, numero\_serie, carga\_kg, carga\_texto, reps, feita (bool), origem (portal \| importacao), registrado\_em | Sem limite no banco (7–8 séries acontecem); o aluno pode adicionar séries no portal |
| `feedback_sessao` | id, dia\_id (único), satisfacao (1–5), dificuldade (1–5), incomodo (bool), ritmo\_ok (bool), texto, enviado\_em | As 4 perguntas + texto livre |

### Evolução e competição

| Tabela | Campos principais | Observações |
| --- | --- | --- |
| `marcas_1rm` | id, aluno\_id, levantamento, carga\_kg, reps, e1rm\_kg, data, origem (cabeçalho \| calculado \| treino \| competição), semana\_id | "205x1" vira carga 205, reps 1 |
| `competicoes` | id, aluno\_id, nome\_evento, data, objetivos, observacoes, comentarios | Aba Planos de Competição |
| `competicao_pedidas` | id, competicao\_id, cenario (ruim \| ideal \| excelente), levantamento, tentativa (1–3), percentual | Carga calculada na hora |
| `competicao_resultados` | id, competicao\_id, levantamento, tentativa, carga\_kg, valida (bool) | Total = soma das melhores válidas |
| `volume_planejado` | id, ciclo\_id, semana\_ordem, grupo (movimento \| músculo), nome, freq\_semana, series\_semana | Quadros de volume |
| `conteudo_referencia` | id, aluno\_id (nulo = todos), tipo (recomendacoes \| outro), conteudo, atualizado\_em | Recomendações; Escala de RPE e a tabela de intensidade ficam fixas no portal |

### Controle de importação

| Tabela | Campos principais | Observações |
| --- | --- | --- |
| `importacoes` | id, aluno\_id, arquivo\_nome, versao\_template ("v2"), enviado\_por, status (prévia \| aplicada \| descartada), relatorio (jsonb), bruto (jsonb), criado\_em | Guarda o que foi lido para auditoria |

Segurança (RLS): o aluno lê só as linhas ligadas ao seu `alunos.perfil_id` e escreve só no campo intervalo\_texto de `exercicios_prescritos` (opcional) e em `series_realizadas` e `feedback_sessao` dos seus dias. O treinador lê e escreve tudo dos seus alunos.

Evolução de 1RM: o gráfico usa duas fontes, o E1RM informado no cabeçalho de cada semana e um E1RM estimado a partir das séries feitas nos levantamentos base. A fórmula da estimativa (Epley, tabela RPE ou outra) depende do Miguel.

## Importação e exportação

O treinador importa o arquivo .xlsx baixado do Google Sheets na página do aluno, revisa uma prévia e só então confirma. Nada entra no banco sem essa confirmação.

### Importação, passo a passo

1. **Arquivo.** Upload de .xlsx (Arquivo > Fazer download > Microsoft Excel). Ler direto do Google Sheets pela API pode vir depois, com a mesma lógica.
2. **Versão do template.** O importador v2 confere a assinatura: C2 começa com "Ludus Actius", U2 = "Escala de RPE", e cada bloco de dia tem o cabeçalho "Exercícios / Séries / Repetições / Peso / Série 1…5 / Equipamento / RPE / Vídeo / Tempo de Intervalo". Se não bater, a importação para e diz qual célula mudou.
3. **Abas.** Toda aba que não seja "Informaçoes Relevantes" nem "Planos de Competição" é semanal. O número da semana sai do nome da aba ("Planilha 3", "Planilha Semana 1"); a ordem das abas desempata.
4. **Aluno.** O nome em E7 é comparado com o aluno escolhido. Diferença gera aviso, não bloqueio.
5. **Blocos de dia.** Varrer a coluna B: nome do dia → linha L; "Exercícios" em L+1; exercícios de L+3 até a linha antes de "Satisfação geral…". Comentários e feedback vêm das faixas mescladas U:X e Z:AB que começam em L+1.
6. **Linhas.** B vazio → ignorar. "DESCANSO" → dia de descanso. Só o nome (ex.: "Cardio") → exercício sem séries.
7. **Interpretação de valores:**
   - Número com unidade ("80kg", "157,5") → número em kg; o texto original é mantido.
   - "PC" → peso corporal (carga\_kg nulo, carga\_texto = "PC").
   - Faixa ("6 a 10", "8 a 10") → reps\_min/reps\_max; tempo ("15seg") → só texto.
   - "4x8" na coluna Séries → séries 4, reps 8.
   - RPE que o Sheets transformou em data (formato d/m) → faixa dia-mês (06/07 → 6–7), com aviso.
   - E1RM "205x1" → carga 205, reps 1.
8. **Prévia.** Mostra semana por semana o que vai ser criado, alterado ou ignorado, com os avisos.
9. **Aplicar.** Grava tudo numa transação e salva o relatório em `importacoes`.

### Regras de reimportação (Supabase manda)

- A chave de uma linha é (semana, dia, posição). Reimportar a mesma semana atualiza a prescrição dessas linhas.
- Séries realizadas e feedback registrados no portal nunca são apagados nem sobrescritos pela planilha.
- Se a planilha traz séries realizadas e o portal não tem nada para aquela linha, elas entram com origem = importação. Isso serve para trazer o histórico antigo.
- Se as duas têm valores diferentes, vale o portal e a diferença aparece no relatório.
- Se uma linha com registro do aluno sumiu ou mudou de exercício na planilha, a prévia pede confirmação antes de mexer.
- Abas de referência: na v1 o portal mostra o conteúdo importado mais recente. Como o treinador não reenvia a planilha por causa delas, essa parte pode ser atualizada por um botão "reimportar só referências" ou editada no portal (ver dúvidas).

### Exportação

- Gera um .xlsx no layout v2 por aluno, uma aba por semana do ciclo, mais as duas abas de referência.
- Cada dia ganha tantas linhas quantos exercícios tiver, como na planilha preenchida. Séries realizadas vão para F…O (até 5; da 6ª em diante entram como texto nos Comentários do dia, para não mudar o layout), feedback para C/F/N/S da linha de feedback e para Z:AB.
- Valores com texto original voltam como texto ("PC", "6 a 10"); a faixa de RPE volta como texto "6-7", para o Sheets não virar data.
- Uma planilha exportada pode ser reimportada sem perda: a regra de reimportação acima garante isso.

## Telas principais

São 5 telas para o aluno e 5 para o treinador, todas atrás do login Google. O aluno usa principalmente no celular, durante o treino, então a tela do treino do dia precisa funcionar bem com uma mão.

### Aluno

| Tela | O que mostra | O que o aluno faz |
| --- | --- | --- |
| Início | Semana atual com Dia 1, Dia 2…, quais já têm registro e feedback, objetivo do ciclo | Abre o dia |
| Treino do dia | Exercícios na ordem, com séries, reps, carga e RPE alvo, equipamento, intervalo e comentário do treinador | Registra carga e reps por série (pré-preenchidas com a prescrição), pode anotar o intervalo, marca exercício não feito, responde as 4 perguntas e escreve o feedback |
| Histórico | Semanas anteriores, do mesmo jeito que o treino do dia, só leitura | Consulta; busca por exercício |
| Evolução | Gráfico de E1RM de agachamento, supino e terra ao longo do tempo; melhores marcas; evolução de carga por exercício | Escolhe exercício e período |
| Informações | Recomendações, escala de RPE, tabela de % com kg calculados pelo seu E1RM, plano do ciclo e plano de competição | Só leitura |

### Treinador

| Tela | O que mostra | O que o treinador faz |
| --- | --- | --- |
| Alunos | Lista com último treino registrado, semanas sem feedback e alerta de incômodo = Sim | Cadastra aluno por e-mail, ativa ou desativa |
| Aluno | Dados, E1RM atual, ciclos e semanas, gráfico de evolução | Edita dados; abre uma semana |
| Semana do aluno | Prescrição e registro lado a lado, feedback de cada dia | Escreve comentário por dia; ajustes pequenos na prescrição |
| Importar planilha | Upload, prévia com avisos, relatório final | Confirma ou descarta |
| Exportar | Escolha de aluno e semanas | Baixa o .xlsx |

Aluno desativado (deixou de pagar) continua conseguindo entrar e ver o histórico, mas não recebe semanas novas. Pagamento fica fora do portal.

## Dúvidas para o Miguel e pendências

As perguntas 1 a 6 mudam o modelo de dados; as outras podem esperar o início do desenvolvimento.

### Mudam o modelo

1. Respondida (Victor, 02/12): o Guilherme Gortz é treinador do Miguel, e o Miguel usa o mesmo modelo para si. O treinador do portal é o Miguel; os campos Treinador e CREF do cabeçalho são só informativos, sem validação.
2. Respondida (Miguel, 02/12): Peso (E) e RPE (Q) são prescrição do treinador. Ele usa só RPE, RPE + peso ou só peso, conforme o aluno. Quando só há RPE, o aluno escolhe a carga por ele.
3. Respondida (Miguel, 02/12): o aluno não registra RPE. Ele preenche peso e repetições de cada série e o Feedback do aluno. Comentários (U:X) são só do treinador.
4. Faixas de RPE como "6-7" o Sheets transforma em data (aparece 06/07). O importador já converte de volta, então não é urgente. Para evitar de vez, basta formatar a coluna RPE como texto simples no modelo.
5. Respondida (Miguel, 02/12): 5 séries cobrem a maioria, mas alguns alunos fazem 7 ou 8. O portal aceita qualquer número de séries; a planilha continua com 5 colunas.
6. Respondida (Miguel, 02/12): não existem dias fixos. Segunda a Domingo na planilha é só por facilidade; no portal vira Dia 1, Dia 2… na ordem dos blocos.

### Podem esperar

7. A coluna Vídeo (R) seria um link de demonstração do exercício, enviado por você, ou o vídeo do aluno?
8. Parcialmente respondida (Miguel, 02/12): Tempo de Intervalo é usado; o treinador pode preencher e alguns alunos também preenchem, sem ser obrigatório. Falta saber se Equipamento (P) é usado.
9. A Data (E12) é o início da semana ou do ciclo? Estava igual nas duas abas. E o que vai em Período?
10. Os nomes das abas: "Planilha 1…5" ou "Planilha Semana 0, 1…"? O ciclo tem no máximo 5 semanas? O Macrociclo diz 8 semanas, mas tem 12 colunas.
11. Como você calcula o E1RM: pela tabela de intensidade relativa (RPE × reps), por fórmula (Epley/Brzycki) ou só por teste? Isso define o gráfico de evolução.
12. Kettlebells por cor ("ktb amarelo", "VG"): vale ter uma tabela cor → kg para os gráficos?
13. Os nomes dos exercícios variam ("Supino Comp TNG", "Supino Comp Pausado", "Supino Comp com Pausa"). Podemos montar um catálogo para juntar variações no histórico?
14. Informações Relevantes e Planos de Competição: o aluno deve ver essas abas no portal? Você prefere editá-las no portal ou continuar na planilha e reimportar?
15. O aluno pode editar o registro depois de enviar o feedback? Até quando?
16. Quando o aluno pula um exercício (como a elevação pélvica na semana 1), basta marcar "não feito" e explicar no feedback?
17. Aluno que deixou de pagar continua vendo o histórico antigo?

### Identidade visual

O material chegou na pasta do projeto (C:\\Projetos\\Ludus Actius\\Imagens): 9 imagens com o capacete sozinho em preto, o logo completo em fundo claro (cinza e preto), um banner escuro e 3 páginas de apresentação ("Consultoria online de treinamento desportivo", "Conheça-nos", "Faça parte do Ludus!"). As cores abaixo foram medidas nas imagens e são aproximadas.

| Papel | Cor | Onde aparece |
| --- | --- | --- |
| Vermelho da marca | #B32129 (varia de #AF2028 a #BB2527) | Ponta do capacete, MMXIV, faixas diagonais |
| Fundo escuro | #1E1E20 a #2E2E30 | Banner e páginas de apresentação |
| Cinza médio | #656665 | Metade do capacete, texto do logo |
| Cinza claro | #D9D9D9 | Metade clara do capacete |
| Texto claro | #FFFFFF | Texto sobre fundo escuro |

Tipografia: os títulos usam serifada romana em versalete (parecida com Trajan ou Cinzel) e o texto corrido usa serifada clássica (parecida com EB Garamond). Ainda falta o logo em vetor (SVG ou PDF) e o nome exato das fontes. A apresentação também cita Guilherme Görtz como treinador e Miguel Pita como auxiliar, o que pode virar conteúdo do site público depois.
