-- Testes da importação da planilha (pgTAP). Rodar com: npx supabase test db
-- Usa os usuários do seed.sql (treinador, aluno ativo, aluno inativo).
begin;
select plan(31);

create function pg_temp.entrar(p_uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
create function pg_temp.sair() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
end $$;

-- Ids e uma planilha mínima: semana 1, Dia 1 com 2 exercícios (com histórico e feedback) e Dia 7 de descanso.
select set_config('t.aluno', (select id::text from public.alunos where email_convite = 'aluno@exemplo.test'), true);
select set_config('t.inativo', (select id::text from public.alunos where email_convite = 'inativo@exemplo.test'), true);
create function pg_temp.dados(p_nome1 text default 'Agachamento', p_com_ex2 boolean default true, p_publicar boolean default true, p_ciclo uuid default null)
returns jsonb language sql as $$
  select jsonb_build_object(
    'ciclo', jsonb_build_object('id', p_ciclo, 'objetivos', 'Total de 500 kg'),
    'categoria', '93kg',
    'recomendacoes', '1- Respeite o RPE.',
    'semanas', jsonb_build_array(jsonb_build_object(
      'numero', 1, 'aba', 'Planilha 1', 'data_inicio', '2026-11-23', 'periodo', null, 'publicar', p_publicar,
      'e1rm', '[{"levantamento":"agachamento","carga_kg":205,"reps":1},{"levantamento":"supino","carga_kg":150,"reps":3}]'::jsonb,
      'dias', jsonb_build_array(
        jsonb_build_object('numero', 1, 'descanso', false, 'comentario', 'Desce controlado',
          'feedback', '{"satisfacao":5,"dificuldade":2,"incomodo":false,"ritmo_ok":true,"texto":"Boa sessão"}'::jsonb,
          'exercicios', jsonb_build_array(
            jsonb_build_object('posicao', 1, 'nome', p_nome1, 'series_qtd', 3, 'reps_min', 5, 'reps_max', 5,
              'carga_kg', 150, 'rpe_min', 6, 'rpe_max', 7,
              'series', '[{"numero":1,"carga_kg":150,"reps":5},{"numero":2,"carga_kg":150,"reps":5}]'::jsonb)
          ) || case when p_com_ex2 then jsonb_build_array(
            jsonb_build_object('posicao', 2, 'nome', 'Flexão Nórdica', 'series_qtd', 4, 'series_texto', '4x8',
              'reps_min', 8, 'reps_max', 8, 'carga_texto', 'PC', 'series', '[]'::jsonb)) else '[]'::jsonb end),
        jsonb_build_object('numero', 7, 'descanso', true, 'exercicios', '[]'::jsonb)))))
$$;

-- ---------- Quem pode ----------
select pg_temp.entrar('22222222-2222-2222-2222-222222222222');
select throws_ok($$ select public.aplicar_importacao(current_setting('t.aluno')::uuid, 'p.xlsx', pg_temp.dados()) $$,
  '42501', null, 'aluno não importa planilha');
select pg_temp.sair();

-- ---------- Prévia (simulação) não grava nada ----------
select pg_temp.entrar('11111111-1111-1111-1111-111111111111');
select set_config('t.semanas_antes', (select count(*)::text from public.semanas), true);
select set_config('t.previa', public.aplicar_importacao(current_setting('t.aluno')::uuid, 'p.xlsx', pg_temp.dados(), '{"abas":[]}', true)::text, true);
select is(current_setting('t.previa')::jsonb #>> '{semanas,0,acao}', 'criada', 'prévia: semana seria criada');
select is((current_setting('t.previa')::jsonb #>> '{semanas,0,exercicios_criados}')::int, 2, 'prévia: 2 exercícios novos');
select is((current_setting('t.previa')::jsonb #>> '{semanas,0,series_importadas}')::int, 2, 'prévia: 2 séries do histórico');
select is((current_setting('t.previa')::jsonb ->> 'simulacao')::boolean, true, 'prévia marcada como simulação');
select is((select count(*)::text from public.semanas), current_setting('t.semanas_antes'), 'prévia não grava semanas');
select is((select count(*)::int from public.importacoes), 0, 'prévia não grava importação');

-- ---------- Aplicar ----------
select set_config('t.rel', public.aplicar_importacao(current_setting('t.aluno')::uuid, 'p.xlsx', pg_temp.dados(), '{"abas":[]}', false)::text, true);
select set_config('t.ciclo', current_setting('t.rel')::jsonb ->> 'ciclo_id', true);
select set_config('t.semana', current_setting('t.rel')::jsonb #>> '{semanas,0,semana_id}', true);
select is((select publicada_em is not null from public.semanas where id = current_setting('t.semana')::uuid), true, 'semana gravada e publicada');
select is((select objetivos from public.ciclos where id = current_setting('t.ciclo')::uuid), 'Total de 500 kg', 'ciclo novo com objetivos');
select is((select string_agg(numero || ':' || descanso, ',' order by numero) from public.dias where semana_id = current_setting('t.semana')::uuid), '1:false,7:true', 'dias 1 e 7 (descanso)');
select is((select count(*)::int from public.series_realizadas r join public.exercicios_prescritos e on e.id = r.exercicio_prescrito_id
            join public.dias d on d.id = e.dia_id where d.semana_id = current_setting('t.semana')::uuid and r.origem = 'importacao'), 2, 'séries do histórico com origem importação');
select is((select texto from public.feedback_sessao f join public.dias d on d.id = f.dia_id where d.semana_id = current_setting('t.semana')::uuid), 'Boa sessão', 'feedback importado');
select is((select string_agg(levantamento || '=' || coalesce(e1rm_kg::text, '-'), ',' order by levantamento) from public.marcas_1rm where semana_id = current_setting('t.semana')::uuid),
  'agachamento=205.00,supino=-', 'E1RM do cabeçalho (só 1 rep vira e1rm)');
select is((select categoria from public.alunos where id = current_setting('t.aluno')::uuid), '93kg', 'categoria atualizada');
select is((select relatorio is not null and bruto is not null and status = 'aplicada' from public.importacoes), true, 'importação guardada com relatório e bruto');
select is((select conteudo from public.conteudo_referencia where aluno_id is null and tipo = 'recomendacoes'), '1- Respeite o RPE.', 'recomendações gerais atualizadas');

-- ---------- Reimportar a mesma planilha não duplica ----------
select set_config('t.rel', public.aplicar_importacao(current_setting('t.aluno')::uuid, 'p.xlsx', pg_temp.dados(p_ciclo => current_setting('t.ciclo')::uuid), null, false)::text, true);
select is(current_setting('t.rel')::jsonb #>> '{semanas,0,acao}', 'atualizada', 'reimportação atualiza a mesma semana');
select is((current_setting('t.rel')::jsonb #>> '{semanas,0,exercicios_iguais}')::int, 2, 'reimportação: exercícios iguais');
select is((select count(*)::int from public.semanas where ciclo_id = current_setting('t.ciclo')::uuid), 1, 'nenhuma semana duplicada');
select is((select count(*)::int from public.series_realizadas r join public.exercicios_prescritos e on e.id = r.exercicio_prescrito_id
            join public.dias d on d.id = e.dia_id where d.semana_id = current_setting('t.semana')::uuid), 2, 'nenhuma série duplicada');
select pg_temp.sair();

-- ---------- O aluno registra no portal; a planilha não sobrescreve ----------
select pg_temp.entrar('22222222-2222-2222-2222-222222222222');
update public.series_realizadas set carga_kg = 155, origem = 'portal'
 where numero_serie = 1 and exercicio_prescrito_id = (select e.id from public.exercicios_prescritos e join public.dias d on d.id = e.dia_id
   where d.semana_id = current_setting('t.semana')::uuid and e.posicao = 1);
select pg_temp.sair();

select pg_temp.entrar('11111111-1111-1111-1111-111111111111');
select set_config('t.rel', public.aplicar_importacao(current_setting('t.aluno')::uuid, 'p.xlsx', pg_temp.dados(p_ciclo => current_setting('t.ciclo')::uuid), null, false)::text, true);
select is((current_setting('t.rel')::jsonb #>> '{semanas,0,series_mantidas_portal}')::int, 1, 'série do portal mantida');
select is(current_setting('t.rel')::jsonb #>> '{divergencias,0,portal}', '155 × 5', 'diferença aparece no relatório');
select is((select carga_kg from public.series_realizadas where carga_kg = 155)::text, '155.00', 'valor do portal continua');

-- ---------- Planilha troca o exercício que tem registro: conflito ----------
select set_config('t.previa', public.aplicar_importacao(current_setting('t.aluno')::uuid, 'p.xlsx', pg_temp.dados('Agachamento Pausado', p_ciclo => current_setting('t.ciclo')::uuid), null, true)::text, true);
select is(current_setting('t.previa')::jsonb #>> '{conflitos,0,tipo}', 'trocou_exercicio', 'prévia aponta o conflito');
select throws_ok($$ select public.aplicar_importacao(current_setting('t.aluno')::uuid, 'p.xlsx', pg_temp.dados('Agachamento Pausado', p_com_ex2 => false, p_ciclo => current_setting('t.ciclo')::uuid), null, false) $$,
  'P0001', null, 'sem confirmação, conflito barra a importação');
select lives_ok($$ select public.aplicar_importacao(current_setting('t.aluno')::uuid, 'p.xlsx', pg_temp.dados('Agachamento Pausado', p_com_ex2 => false, p_ciclo => current_setting('t.ciclo')::uuid), null, false, true) $$,
  'com confirmação, importa');
select is((select string_agg(e.posicao || ':' || e.nome_original, ',' order by e.posicao) from public.exercicios_prescritos e join public.dias d on d.id = e.dia_id
            where d.semana_id = current_setting('t.semana')::uuid),
  '1:Agachamento Pausado,2:Agachamento', 'exercício novo no lugar; o antigo (com registro) vai para o fim e a Flexão sem registro sai');
select is((select count(*)::int from public.series_realizadas r join public.exercicios_prescritos e on e.id = r.exercicio_prescrito_id
            join public.dias d on d.id = e.dia_id
            where d.semana_id = current_setting('t.semana')::uuid and e.nome_original = 'Agachamento'), 2, 'registros do aluno preservados no exercício antigo');

-- ---------- Aluno desativado: grava sem publicar ----------
select set_config('t.rel', public.aplicar_importacao(current_setting('t.inativo')::uuid, 'p.xlsx', pg_temp.dados(), null, false)::text, true);
select is((current_setting('t.rel')::jsonb #>> '{semanas,0,publicada}')::boolean, false, 'aluno desativado: semana não publicada');
select is(jsonb_array_length(current_setting('t.rel')::jsonb -> 'avisos'), 1, 'aviso de aluno desativado');
select pg_temp.sair();

-- ---------- Outro treinador ----------
insert into public.treinadores_autorizados (email) values ('outro.treinador@exemplo.test');
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data, created_at, updated_at) values
  ('00000000-0000-0000-0000-000000000000', '44444444-4444-4444-4444-444444444444', 'authenticated', 'authenticated', 'outro.treinador@exemplo.test', '{}', now(), now());
select pg_temp.entrar('44444444-4444-4444-4444-444444444444');
select throws_ok($$ select public.aplicar_importacao(current_setting('t.aluno')::uuid, 'p.xlsx', pg_temp.dados()) $$,
  '42501', null, 'outro treinador não importa para aluno que não é dele');
select pg_temp.sair();

select * from finish();
rollback;
