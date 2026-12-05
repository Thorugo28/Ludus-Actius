-- Testes do painel do treinador (etapa 5, pgTAP). Rodar com: npx supabase test db
-- Usa os usuários do seed.sql + a semana de exemplo (supabase/dev/semana-de-exemplo.sql):
-- semana 2 publicada há 7 dias sem feedback, semana 3 atual com feedback no Dia 1, semana 4 rascunho.
begin;
select plan(24);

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

select set_config('t.aluno', (select id::text from public.alunos where email_convite = 'aluno@exemplo.test'), true);
select set_config('t.inativo', (select id::text from public.alunos where email_convite = 'inativo@exemplo.test'), true);
select set_config('t.dia1', (select d.id::text from public.dias d join public.semanas s on s.id = d.semana_id
  where s.aluno_id = current_setting('t.aluno')::uuid and s.numero = 3 and d.numero = 1), true);
select set_config('t.ex1', (select id::text from public.exercicios_prescritos where dia_id = current_setting('t.dia1')::uuid and posicao = 1), true);

-- Um 2º treinador com um aluno, para conferir o isolamento.
insert into public.treinadores_autorizados (email) values ('outro.treinador@exemplo.test');
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data, created_at, updated_at) values
  ('00000000-0000-0000-0000-000000000000', '44444444-4444-4444-4444-444444444444', 'authenticated', 'authenticated', 'outro.treinador@exemplo.test', '{"name":"Outro"}', now(), now());
insert into public.alunos (treinador_id, nome, email_convite) values ('44444444-4444-4444-4444-444444444444', 'Aluno do Outro', 'aluno.outro@exemplo.test');

-- ---------- Lista do painel ----------
select pg_temp.entrar('11111111-1111-1111-1111-111111111111');
select is((select string_agg(nome, ',' order by nome) from public.alunos_painel), 'Aluno Demo,Aluno do Outro,Aluno Inativo', 'treinador mestre vê todos os alunos');
select is((select ultima_semana_numero::int from public.alunos_painel where id = current_setting('t.aluno')::uuid), 3, 'última semana publicada (o rascunho não conta)');
select is((select vinculado from public.alunos_painel where id = current_setting('t.aluno')::uuid), true, 'convite aceito (já entrou)');
select is((select ultimo_treino is not null from public.alunos_painel where id = current_setting('t.aluno')::uuid), true, 'último treino registrado no portal');
select is((select semanas_sem_feedback from public.alunos_painel where id = current_setting('t.aluno')::uuid), 0, 'semana antiga sem feedback não conta se a seguinte teve');
select is((select ultimo_incomodo from public.alunos_painel where id = current_setting('t.aluno')::uuid), null, 'sem incômodo');
select is((select ativo from public.alunos_painel where id = current_setting('t.inativo')::uuid), false, 'inativo aparece como desativado');

-- Incômodo = Sim acende o alerta.
update public.feedback_sessao set incomodo = true where dia_id = current_setting('t.dia1')::uuid;
select is((select ultimo_incomodo is not null from public.alunos_painel where id = current_setting('t.aluno')::uuid), true, 'incômodo recente aparece');
select pg_temp.sair();

-- Sem nenhum feedback, a semana publicada há 7 dias conta (a atual, de hoje, ainda não).
delete from public.feedback_sessao where dia_id = current_setting('t.dia1')::uuid;
select pg_temp.entrar('11111111-1111-1111-1111-111111111111');
select is((select semanas_sem_feedback from public.alunos_painel where id = current_setting('t.aluno')::uuid), 1, 'semana sem feedback há mais de 7 dias');
-- Só o registro do portal conta como treino.
select pg_temp.sair();
update public.series_realizadas set origem = 'importacao';
select pg_temp.entrar('11111111-1111-1111-1111-111111111111');
select is((select ultimo_treino from public.alunos_painel where id = current_setting('t.aluno')::uuid), null, 'histórico importado não conta como treino');
select pg_temp.sair();

select pg_temp.entrar('22222222-2222-2222-2222-222222222222');
select is((select count(*)::int from public.alunos_painel), 1, 'aluno vê no máximo a própria linha');
select pg_temp.sair();

select pg_temp.entrar('44444444-4444-4444-4444-444444444444');
select is((select string_agg(nome || ':' || pode_alterar, ',' order by nome) from public.alunos_painel),
  'Aluno Demo:false,Aluno do Outro:true,Aluno Inativo:false', 'treinador comum vê todos e só altera o dele');
select pg_temp.sair();

select set_config('role', 'anon', true);
select throws_ok($$ select * from public.alunos_painel $$, '42501', null, 'sem login não lê o painel');
select pg_temp.sair();

-- ---------- Convite e desativação ----------
select pg_temp.entrar('11111111-1111-1111-1111-111111111111');
select lives_ok($$ insert into public.alunos (nome, email_convite, categoria) values ('Aluna Nova', 'aluna.nova@exemplo.test', '63kg') $$, 'treinador convida aluno');
select is((select vinculado from public.alunos_painel where email_convite = 'aluna.nova@exemplo.test'), false, 'convite pendente até o 1º login');
select throws_ok($$ insert into public.alunos (nome, email_convite) values ('Repetido', 'aluna.nova@exemplo.test') $$, '23505', null, 'e-mail repetido é recusado');
update public.alunos set ativo = false where email_convite = 'aluna.nova@exemplo.test';
select is((select desativado_em is not null from public.alunos where email_convite = 'aluna.nova@exemplo.test'), true, 'desativar marca a data');
update public.alunos set ativo = true where email_convite = 'aluna.nova@exemplo.test';
select is((select desativado_em from public.alunos where email_convite = 'aluna.nova@exemplo.test'), null, 'reativar limpa a data');

-- ---------- Semana do aluno ----------
update public.dias set comentario_treinador = 'Novo comentário' where id = current_setting('t.dia1')::uuid;
select is((select comentario_treinador from public.dias where id = current_setting('t.dia1')::uuid), 'Novo comentário', 'treinador escreve o comentário do dia');
update public.exercicios_prescritos set carga_kg = 152.5, carga_texto = null, rpe_min = 7, rpe_max = 8 where id = current_setting('t.ex1')::uuid;
select is((select carga_kg::text || '/' || rpe_max::text from public.exercicios_prescritos where id = current_setting('t.ex1')::uuid), '152.50/8.0', 'treinador ajusta a prescrição');
update public.semanas set publicada_em = null where aluno_id = current_setting('t.aluno')::uuid and numero = 3;
select is((select publicada_em from public.semanas where aluno_id = current_setting('t.aluno')::uuid and numero = 3), null, 'treinador despublica a semana');
update public.semanas set publicada_em = now() where aluno_id = current_setting('t.aluno')::uuid and numero = 3;
select pg_temp.sair();

-- Aluno não mexe no comentário nem na prescrição (RLS: nada é alterado).
select pg_temp.entrar('22222222-2222-2222-2222-222222222222');
update public.dias set comentario_treinador = 'hack' where id = current_setting('t.dia1')::uuid;
update public.exercicios_prescritos set carga_kg = 1 where id = current_setting('t.ex1')::uuid;
select pg_temp.sair();
select is((select comentario_treinador from public.dias where id = current_setting('t.dia1')::uuid), 'Novo comentário', 'aluno não altera o comentário');
select is((select carga_kg::text from public.exercicios_prescritos where id = current_setting('t.ex1')::uuid), '152.50', 'aluno não altera a prescrição');

-- Aluno desativado não recebe semana publicada.
insert into public.semanas (aluno_id, numero, rotulo_aba) values (current_setting('t.inativo')::uuid, 9, 'Rascunho');
select pg_temp.entrar('11111111-1111-1111-1111-111111111111');
select throws_ok($$ update public.semanas set publicada_em = now() where aluno_id = current_setting('t.inativo')::uuid and numero = 9 $$,
  'P0001', 'Aluno desativado não recebe semanas novas.', 'publicar para desativado é recusado');
select pg_temp.sair();

select * from finish();
rollback;
