-- =====================================================================
-- Semana de exemplo para testar a área do aluno (SÓ AMBIENTE DE TESTE).
-- Nunca rodar no projeto do Miguel.
--
-- Como usar no projeto de teste (SQL Editor do Supabase):
--   1. Cadastre o aluno antes (ver docs/supabase/passo-a-passo.md, passo 6).
--   2. Troque o e-mail na ÚLTIMA linha deste arquivo pelo e-mail do aluno de teste.
--   3. Rode o arquivo inteiro. Pode rodar de novo: ele recria a semana de exemplo.
-- No Supabase local (supabase db reset) ele roda sozinho depois do seed.sql.
-- =====================================================================

create or replace function pg_temp.criar_semana_de_exemplo(p_email text)
returns void
language plpgsql as $$
declare
  v_aluno uuid;
  v_treinador uuid;
  v_ciclo uuid;
  v_semana uuid;
  v_dia uuid;
  v_ex uuid;
begin
  select id, treinador_id into v_aluno, v_treinador
    from public.alunos where email_convite = lower(btrim(p_email));
  if v_aluno is null then
    raise notice 'Nenhum aluno com o e-mail %; nada foi criado.', p_email;
    return;
  end if;

  -- Recomeça do zero só o que este script cria.
  delete from public.ciclos where aluno_id = v_aluno and nome = 'Base de força · bloco 2 (exemplo)';
  delete from public.semanas where aluno_id = v_aluno and rotulo_aba like 'Exemplo %';
  delete from public.marcas_1rm where aluno_id = v_aluno and origem = 'cabecalho' and semana_id is null;
  delete from public.conteudo_referencia where treinador_id = v_treinador and aluno_id is null and tipo = 'recomendacoes';

  insert into public.ciclos (aluno_id, nome, objetivos, total_semanas)
  values (v_aluno, 'Base de força · bloco 2 (exemplo)',
          'Subir o E1RM do agachamento e consolidar a técnica do supino com pausa até a competição de março.', 5)
  returning id into v_ciclo;

  -- Semana 2 (anterior, publicada) só para existir histórico.
  insert into public.semanas (aluno_id, ciclo_id, numero, rotulo_aba, periodo, publicada_em)
  values (v_aluno, v_ciclo, 2, 'Exemplo Planilha 2', '24/11 a 30/11', now() - interval '7 days');

  -- Semana 3 (atual).
  insert into public.semanas (aluno_id, ciclo_id, numero, rotulo_aba, periodo, publicada_em)
  values (v_aluno, v_ciclo, 3, 'Exemplo Planilha 3', '01/12 a 07/12', now())
  returning id into v_semana;

  -- Dia 1: RPE + peso, só RPE com faixa, só peso; já feito e com feedback.
  insert into public.dias (semana_id, numero, comentario_treinador)
  values (v_semana, 1, 'Desce controlado no agachamento, pausa curta no buraco.') returning id into v_dia;
  insert into public.exercicios_prescritos (dia_id, posicao, nome_original, series_qtd, reps_min, reps_max, carga_kg, rpe_min, rpe_max, equipamento, intervalo_texto)
  values (v_dia, 1, 'Agachamento', 5, 3, 3, 150, 7, 7, 'Cinto', '3 min') returning id into v_ex;
  insert into public.series_realizadas (exercicio_prescrito_id, numero_serie, carga_kg, reps, feita)
  select v_ex, n, 150, 3, true from generate_series(1, 5) n;
  insert into public.exercicios_prescritos (dia_id, posicao, nome_original, series_qtd, reps_min, reps_max, reps_texto, rpe_min, rpe_max)
  values (v_dia, 2, 'Supino Comp TNG', 4, 6, 10, '6 a 10', 6, 7) returning id into v_ex;
  insert into public.series_realizadas (exercicio_prescrito_id, numero_serie, carga_kg, reps, feita)
  values (v_ex, 1, 90, 10, true), (v_ex, 2, 92.5, 8, true), (v_ex, 3, 92.5, 8, true), (v_ex, 4, 92.5, 7, true);
  insert into public.exercicios_prescritos (dia_id, posicao, nome_original, series_qtd, reps_min, reps_max, carga_kg)
  values (v_dia, 3, 'Remada curvada', 4, 10, 10, 70) returning id into v_ex;
  insert into public.series_realizadas (exercicio_prescrito_id, numero_serie, carga_kg, reps, feita)
  select v_ex, n, 70, 10, true from generate_series(1, 4) n;
  insert into public.feedback_sessao (dia_id, satisfacao, dificuldade, incomodo, ritmo_ok, texto)
  values (v_dia, 4, 3, false, true, 'Agachamento saiu leve, última série do supino pesou.');

  -- Dia 2: "4x8", PC + tempo, só o nome; começado.
  insert into public.dias (semana_id, numero, comentario_treinador)
  values (v_semana, 2, 'Foco em empurrar o chão no terra; sem puxar com as costas.') returning id into v_dia;
  insert into public.exercicios_prescritos (dia_id, posicao, nome_original, series_qtd, reps_min, reps_max, carga_kg, rpe_min, rpe_max, equipamento, intervalo_texto)
  values (v_dia, 1, 'Levantamento terra', 5, 2, 2, 180, 7, 7, 'Cinto', '3 a 4 min') returning id into v_ex;
  insert into public.series_realizadas (exercicio_prescrito_id, numero_serie, carga_kg, reps, feita)
  values (v_ex, 1, 180, 2, true), (v_ex, 2, 180, 2, true);
  insert into public.exercicios_prescritos (dia_id, posicao, nome_original, series_qtd, series_texto, reps_min, reps_max, carga_kg, rpe_min, rpe_max)
  values (v_dia, 2, 'Supino inclinado com halteres', 4, '4x8', 8, 8, 30, 8, 8);
  insert into public.exercicios_prescritos (dia_id, posicao, nome_original, series_qtd, reps_texto, carga_texto, intervalo_texto)
  values (v_dia, 3, 'Prancha', 3, '40seg', 'PC', '60 s');
  insert into public.exercicios_prescritos (dia_id, posicao, nome_original)
  values (v_dia, 4, 'Cardio');

  -- Dia 3: 8 séries só RPE, peso, kettlebell por cor.
  insert into public.dias (semana_id, numero) values (v_semana, 3) returning id into v_dia;
  insert into public.exercicios_prescritos (dia_id, posicao, nome_original, series_qtd, reps_min, reps_max, rpe_min, rpe_max, equipamento)
  values (v_dia, 1, 'Agachamento pausado', 8, 2, 2, 7, 8, 'Cinto');
  insert into public.exercicios_prescritos (dia_id, posicao, nome_original, series_qtd, reps_min, reps_max, carga_kg, rpe_min, rpe_max)
  values (v_dia, 2, 'Supino reto', 5, 3, 3, 105, 8, 8);
  insert into public.exercicios_prescritos (dia_id, posicao, nome_original, series_qtd, reps_min, reps_max, carga_texto)
  values (v_dia, 3, 'Swing com kettlebell', 3, 15, 15, 'ktb amarelo');

  -- Dia 4.
  insert into public.dias (semana_id, numero) values (v_semana, 4) returning id into v_dia;
  insert into public.exercicios_prescritos (dia_id, posicao, nome_original, series_qtd, reps_min, reps_max, carga_kg, rpe_min, rpe_max, equipamento)
  values (v_dia, 1, 'Terra romeno', 3, 8, 8, 120, 7, 7, 'Straps');
  insert into public.exercicios_prescritos (dia_id, posicao, nome_original, series_qtd, reps_min, reps_max, reps_texto, rpe_min, rpe_max)
  values (v_dia, 2, 'Desenvolvimento', 4, 6, 10, '6 a 10', 7, 8);
  insert into public.exercicios_prescritos (dia_id, posicao, nome_original, series_qtd, series_texto, reps_min, reps_max, carga_kg)
  values (v_dia, 3, 'Elevação pélvica', 3, '3x12', 12, 12, 80);

  -- Dia 5: descanso.
  insert into public.dias (semana_id, numero, descanso) values (v_semana, 5, true);

  -- Semana 4 em rascunho (não publicada): o aluno NÃO deve ver.
  insert into public.semanas (aluno_id, ciclo_id, numero, rotulo_aba)
  values (v_aluno, v_ciclo, 4, 'Exemplo Planilha 4 (rascunho)');

  insert into public.marcas_1rm (aluno_id, levantamento, carga_kg, reps, e1rm_kg, origem)
  values (v_aluno, 'agachamento', 190, 1, 190, 'cabecalho'),
         (v_aluno, 'supino', 125, 1, 125, 'cabecalho'),
         (v_aluno, 'terra', 220, 1, 220, 'cabecalho');

  -- Texto de exemplo: o oficial vem da aba "Informações Relevantes" (uma recomendação por linha).
  insert into public.conteudo_referencia (treinador_id, aluno_id, tipo, conteudo)
  values (v_treinador, null, 'recomendacoes', concat_ws(E'\n',
    'Respeite o peso ou o RPE proposto. Se o peso parecer pesado demais para o RPE do dia, ajuste a carga e anote.',
    'Faça o aquecimento antes do primeiro exercício principal.',
    'Registre peso e repetições de cada série logo depois de fazer.',
    'Se sentir dor ou incômodo, pare o exercício e conte no feedback do dia.',
    'Responda o feedback no fim de cada treino: ele orienta a semana seguinte.'));

  raise notice 'Semana de exemplo criada para %.', p_email;
end $$;

-- >>> Troque o segundo e-mail pelo do seu aluno de teste <<<
select pg_temp.criar_semana_de_exemplo(e) from unnest(array['aluno@exemplo.test', 'gamervideobr@gmail.com']) e;
