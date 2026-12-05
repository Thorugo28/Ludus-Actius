-- Papéis (pgTAP): treinador mestre (admin), treinador comum, treinador que também é aluno
-- e gestão de treinadores. Rodar com: npx supabase test db
-- Usa os usuários do seed.sql (treinador@ = admin) + a semana de exemplo do Aluno Demo.
begin;
select plan(41);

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

-- Treinador comum (4444) com um aluno, e que também é aluno do admin. Intruso sem convite (6666).
insert into public.treinadores_autorizados (email, nome) values ('outro.treinador@exemplo.test', 'Outro Treinador');
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data, created_at, updated_at) values
  ('00000000-0000-0000-0000-000000000000', '44444444-4444-4444-4444-444444444444', 'authenticated', 'authenticated', 'outro.treinador@exemplo.test', '{"name":"Outro"}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '66666666-6666-6666-6666-666666666666', 'authenticated', 'authenticated', 'intruso@exemplo.test', '{}', now(), now());
insert into public.alunos (treinador_id, nome, email_convite) values
  ('44444444-4444-4444-4444-444444444444', 'Aluno do Outro', 'aluno.outro@exemplo.test'),
  ('11111111-1111-1111-1111-111111111111', 'Outro Como Aluno', 'outro.treinador@exemplo.test');

select set_config('t.demo', (select id::text from public.alunos where email_convite = 'aluno@exemplo.test'), true);
select set_config('t.do_outro', (select id::text from public.alunos where email_convite = 'aluno.outro@exemplo.test'), true);
select set_config('t.outro_aluno', (select id::text from public.alunos where email_convite = 'outro.treinador@exemplo.test'), true);
select set_config('t.ex_demo', (select e.id::text from public.exercicios_prescritos e join public.dias d on d.id = e.dia_id
  join public.semanas s on s.id = d.semana_id where s.aluno_id = current_setting('t.demo')::uuid and s.numero = 3 limit 1), true);

-- Semana publicada do treinador-aluno, para ele registrar como aluno.
with s as (insert into public.semanas (aluno_id, numero, rotulo_aba, publicada_em)
           values (current_setting('t.outro_aluno')::uuid, 1, 'S1', now()) returning id),
     d as (insert into public.dias (semana_id, numero) select id, 1 from s returning id)
insert into public.exercicios_prescritos (dia_id, posicao, nome_original) select id, 1, 'Agachamento' from d;
select set_config('t.ex_outro', (select e.id::text from public.exercicios_prescritos e join public.dias d on d.id = e.dia_id
  join public.semanas s on s.id = d.semana_id where s.aluno_id = current_setting('t.outro_aluno')::uuid), true);

-- ---------- Treinador que também é aluno ----------
select is((select papel from public.perfis where id = '44444444-4444-4444-4444-444444444444'), 'treinador', 'papel principal continua treinador');
select is((select perfil_id from public.alunos where id = current_setting('t.outro_aluno')::uuid), '44444444-4444-4444-4444-444444444444'::uuid,
  'convite de aluno liga também quem é treinador');

select pg_temp.entrar('44444444-4444-4444-4444-444444444444');
select results_eq($$ select papel, treinador, admin, aluno_id is not null from public.meu_acesso() $$,
  $$ values ('treinador'::text, true, false, true) $$, 'meu_acesso: treinador comum que também é aluno');
select is(private.acesso_aluno(current_setting('t.outro_aluno')::uuid), 'aluno', 'na própria linha de aluno ele é aluno');
select lives_ok($$ insert into public.series_realizadas (exercicio_prescrito_id, numero_serie, carga_kg, reps, feita)
  values (current_setting('t.ex_outro')::uuid, 1, 120, 5, true) $$, 'registra o próprio treino como aluno');
update public.semanas set periodo = 'eu mesmo' where aluno_id = current_setting('t.outro_aluno')::uuid;
select is((select count(*)::int from public.semanas where periodo = 'eu mesmo'), 0, 'não altera a própria prescrição (o responsável é o admin)');

-- ---------- Treinador comum: vê todos, altera só os dele ----------
select is((select count(*)::int from public.alunos), 4, 'vê todos os alunos');
select is((select count(*)::int from public.semanas where aluno_id = current_setting('t.demo')::uuid), 3, 'vê as semanas de aluno de outro, rascunho inclusive');
select is(private.acesso_aluno(current_setting('t.demo')::uuid), 'leitor', 'aluno de outro: só leitura');
select is(private.acesso_aluno(current_setting('t.do_outro')::uuid), 'treinador', 'aluno dele: altera');
update public.alunos set observacoes = 'ok' where id = current_setting('t.do_outro')::uuid;
select is((select observacoes from public.alunos where id = current_setting('t.do_outro')::uuid), 'ok', 'altera o aluno dele');
update public.alunos set observacoes = 'hack' where id = current_setting('t.demo')::uuid;
update public.semanas set publicada_em = now() where aluno_id = current_setting('t.demo')::uuid and publicada_em is null;
update public.dias set comentario_treinador = 'hack' where semana_id in (select id from public.semanas where aluno_id = current_setting('t.demo')::uuid);
select throws_ok($$ insert into public.series_realizadas (exercicio_prescrito_id, numero_serie, reps) values (current_setting('t.ex_demo')::uuid, 9, 1) $$,
  '42501', null, 'não registra série em aluno de outro');
select throws_ok(format($$ select public.registrar_exercicio(%L, true) $$, current_setting('t.ex_demo')), '42501', null,
  'não marca "não fiz" em aluno de outro');
select throws_ok($$ update public.alunos set treinador_id = '11111111-1111-1111-1111-111111111111' where id = current_setting('t.do_outro')::uuid $$,
  '42501', null, 'não passa o aluno dele para outro treinador');
select throws_ok($$ insert into public.alunos (treinador_id, nome, email_convite) values ('11111111-1111-1111-1111-111111111111', 'X', 'x@exemplo.test') $$,
  '42501', null, 'não cadastra aluno para outro treinador');
select lives_ok($$ insert into public.alunos (nome, email_convite) values ('Meu Novo', 'meu.novo@exemplo.test') $$, 'cadastra aluno para si');
select throws_ok($$ select * from public.listar_treinadores() $$, '42501', null, 'não lista treinadores');
select throws_ok($$ select public.salvar_treinador('y@exemplo.test') $$, '42501', null, 'não adiciona treinador');
select pg_temp.sair();

select is((select observacoes from public.alunos where id = current_setting('t.demo')::uuid), null, 'aluno de outro: dados intactos');
select is((select count(*)::int from public.semanas where aluno_id = current_setting('t.demo')::uuid and publicada_em is null), 1, 'aluno de outro: rascunho continua rascunho');
select is((select count(*)::int from public.dias where comentario_treinador = 'hack'), 0, 'aluno de outro: comentário intacto');

-- ---------- Admin ----------
select pg_temp.entrar('11111111-1111-1111-1111-111111111111');
select results_eq($$ select papel, treinador, admin from public.meu_acesso() $$, $$ values ('treinador'::text, true, true) $$, 'meu_acesso: admin');
update public.alunos set observacoes = 'pelo admin' where id = current_setting('t.do_outro')::uuid;
select is((select observacoes from public.alunos where id = current_setting('t.do_outro')::uuid), 'pelo admin', 'admin altera aluno de outro treinador');
select is((select pode_alterar from public.alunos_painel where id = current_setting('t.do_outro')::uuid), true, 'painel: admin pode alterar todos');
select is((select treinador_nome from public.alunos_painel where id = current_setting('t.do_outro')::uuid), 'Outro Treinador', 'painel mostra o responsável');
select is((select count(*)::int from public.listar_treinadores()), 2, 'admin lista os treinadores');
select is(private.aluno_das_recomendacoes(current_setting('t.do_outro')::uuid), current_setting('t.do_outro')::uuid,
  'admin importando aluno de outro grava recomendação só do aluno');
select is(private.aluno_das_recomendacoes(current_setting('t.demo')::uuid), null, 'responsável grava a recomendação geral');
select throws_ok($$ select public.remover_treinador('outro.treinador@exemplo.test') $$, 'P0001',
  'Este treinador ainda é responsável por alunos. Passe os alunos para outro treinador antes.', 'não remove treinador com alunos');
select throws_ok($$ select public.remover_treinador('treinador@exemplo.test') $$, 'P0001', null, 'não remove a si mesmo');
select throws_ok($$ select public.salvar_treinador('treinador@exemplo.test', null, false) $$, 'P0001', null, 'não tira o próprio admin');
select throws_ok($$ update public.alunos set treinador_id = '66666666-6666-6666-6666-666666666666' where id = current_setting('t.do_outro')::uuid $$,
  'P0001', 'O responsável pelo aluno precisa ser um treinador.', 'responsável tem que ser treinador');

-- Promove o intruso a treinador e depois remove.
select lives_ok($$ select public.salvar_treinador(' Intruso@Exemplo.test ', 'Novo Treinador') $$, 'admin adiciona treinador');
select is((select papel from public.perfis where id = '66666666-6666-6666-6666-666666666666'), 'treinador', 'quem já tinha entrado vira treinador na hora');
select pg_temp.sair();
select is(private.hook_antes_de_criar_usuario('{"user":{"email":"intruso@exemplo.test"}}'), '{}'::jsonb, 'hook libera o treinador novo');
select pg_temp.entrar('11111111-1111-1111-1111-111111111111');
select lives_ok($$ select public.remover_treinador('intruso@exemplo.test') $$, 'admin remove treinador sem alunos');
select is((select papel from public.perfis where id = '66666666-6666-6666-6666-666666666666'), null, 'removido perde o papel');

-- Passa os alunos do treinador comum para o admin e remove o treinador: ele continua aluno.
update public.alunos set treinador_id = '11111111-1111-1111-1111-111111111111' where treinador_id = '44444444-4444-4444-4444-444444444444';
select lives_ok($$ select public.remover_treinador('outro.treinador@exemplo.test') $$, 'remove depois de passar os alunos');
select pg_temp.sair();
select is((select papel from public.perfis where id = '44444444-4444-4444-4444-444444444444'), 'aluno', 'treinador removido que também é aluno vira só aluno');

select pg_temp.entrar('44444444-4444-4444-4444-444444444444');
select is((select count(*)::int from public.alunos), 1, 'sem a função de treinador, vê só a própria linha de aluno');
select pg_temp.sair();

select pg_temp.entrar('22222222-2222-2222-2222-222222222222');
select isnt(public.recomendacoes_do_aluno(current_setting('t.demo')::uuid), null, 'aluno lê a recomendação geral do responsável');
select pg_temp.sair();

select * from finish();
rollback;
