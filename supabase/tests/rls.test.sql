-- Testes de RLS e regras de acesso (pgTAP). Rodar com: npx supabase test db
-- Usa os usuários do seed.sql + a semana de exemplo (supabase/dev/semana-de-exemplo.sql).
begin;
select plan(32);

-- Helpers: "entrar" como um usuário.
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

-- Dados extras como admin: um 2º treinador com um aluno, e um intruso sem convite.
insert into public.treinadores_autorizados (email) values ('outro.treinador@exemplo.test');
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data, created_at, updated_at) values
  ('00000000-0000-0000-0000-000000000000', '44444444-4444-4444-4444-444444444444', 'authenticated', 'authenticated', 'outro.treinador@exemplo.test', '{"name":"Outro"}', now(), now()),
  ('00000000-0000-0000-0000-000000000000', '66666666-6666-6666-6666-666666666666', 'authenticated', 'authenticated', 'intruso@exemplo.test', '{}', now(), now());
insert into public.alunos (treinador_id, nome, email_convite) values ('44444444-4444-4444-4444-444444444444', 'Aluno do Outro', 'aluno.outro@exemplo.test');
-- Convite feito DEPOIS do 1º login: vincula pelo trigger do Auth quando o usuário surgir.
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data, created_at, updated_at) values
  ('00000000-0000-0000-0000-000000000000', '55555555-5555-5555-5555-555555555555', 'authenticated', 'authenticated', 'Aluno.Outro@Exemplo.test', '{"full_name":"Aluno do Outro"}', now(), now());

-- ---------- Perfis e convites ----------
select is((select papel from public.perfis where id = '11111111-1111-1111-1111-111111111111'), 'treinador', 'e-mail autorizado vira treinador');
select is((select papel from public.perfis where id = '22222222-2222-2222-2222-222222222222'), 'aluno', 'convidado vira aluno');
select is((select perfil_id from public.alunos where email_convite = 'aluno@exemplo.test'), '22222222-2222-2222-2222-222222222222'::uuid, 'convite ligado ao perfil no 1º login');
select is((select perfil_id from public.alunos where email_convite = 'aluno.outro@exemplo.test'), '55555555-5555-5555-5555-555555555555'::uuid, 'e-mail com maiúsculas também liga o convite');
select is((select papel from public.perfis where id = '66666666-6666-6666-6666-666666666666'), null, 'sem convite fica sem papel');

-- ---------- Hook do Auth ----------
select is(private.hook_antes_de_criar_usuario('{"user":{"email":"ALUNO@exemplo.test"}}'), '{}'::jsonb, 'hook libera convidado');
select is(private.hook_antes_de_criar_usuario('{"user":{"email":"treinador@exemplo.test"}}'), '{}'::jsonb, 'hook libera treinador');
select is((private.hook_antes_de_criar_usuario('{"user":{"email":"x@gmail.com"}}') -> 'error' ->> 'http_code')::int, 403, 'hook recusa quem não foi convidado');

-- ---------- Intruso (logado, sem convite) ----------
select pg_temp.entrar('66666666-6666-6666-6666-666666666666');
select is((select papel from public.meu_acesso()), null, 'meu_acesso: intruso sem papel');
select is((select count(*) from public.alunos)::int, 0, 'intruso não vê alunos');
select is((select count(*) from public.semanas)::int, 0, 'intruso não vê semanas');
select is((select count(*) from public.conteudo_referencia)::int, 0, 'intruso não vê recomendações');
select throws_ok($$ insert into public.alunos (treinador_id, nome, email_convite) values ('66666666-6666-6666-6666-666666666666', 'X', 'x@x.com') $$, '42501', null, 'intruso não cria aluno');
select pg_temp.sair();

-- ---------- Aluno ativo ----------
select pg_temp.entrar('22222222-2222-2222-2222-222222222222');
select results_eq($$ select papel, ativo from public.meu_acesso() $$, $$ values ('aluno'::text, true) $$, 'meu_acesso: aluno ativo');
select is((select count(*) from public.alunos)::int, 1, 'aluno vê só a própria linha de aluno');
select is((select count(*) from public.semanas)::int, 2, 'aluno vê só semanas publicadas (rascunho escondido)');
select is((select count(*) from public.dias d join public.semanas s on s.id = d.semana_id where s.numero = 3)::int, 5, 'aluno vê os dias da semana atual');
select lives_ok($$ insert into public.series_realizadas (exercicio_prescrito_id, numero_serie, carga_kg, reps, feita)
  select e.id, 1, 100, 3, true from public.exercicios_prescritos e where e.nome_original = 'Supino reto' $$, 'aluno registra série');
select lives_ok($$ insert into public.feedback_sessao (dia_id, satisfacao, texto)
  select d.id, 5, 'ok' from public.dias d join public.semanas s on s.id = d.semana_id where s.numero = 3 and d.numero = 3 $$, 'aluno envia feedback');
select lives_ok($$ select public.registrar_exercicio((select id from public.exercicios_prescritos where nome_original = 'Cardio'), true, '2 min', true) $$, 'aluno marca "não fiz" e intervalo');
select is((select nao_feito::text || '|' || intervalo_texto from public.exercicios_prescritos where nome_original = 'Cardio'), 'true|2 min', 'registrar_exercicio gravou');
-- Não pode mexer na prescrição: o UPDATE não acha linha (RLS) e nada muda.
update public.exercicios_prescritos set carga_kg = 999 where nome_original = 'Supino reto';
select is((select count(*) from public.exercicios_prescritos where carga_kg = 999)::int, 0, 'aluno não altera a prescrição');
select throws_ok($$ insert into public.semanas (aluno_id, numero) select id, 9 from public.alunos $$, '42501', null, 'aluno não cria semana');
select pg_temp.sair();

-- ---------- Outro treinador ----------
select pg_temp.entrar('44444444-4444-4444-4444-444444444444');
select is((select count(*) from public.alunos)::int, 3, 'treinador comum vê todos os alunos');
select ok((select count(*) from public.series_realizadas) > 0, 'treinador comum lê as séries de aluno de outro');
update public.exercicios_prescritos set carga_kg = 1 where nome_original = 'Supino reto';
select is((select count(*) from public.exercicios_prescritos where carga_kg = 1)::int, 0, 'treinador comum não altera a prescrição de aluno de outro');
select pg_temp.sair();

-- ---------- Aluno de outro treinador ----------
select set_config('teste.exercicio', (select id::text from public.exercicios_prescritos where nome_original = 'Supino reto'), true);
select pg_temp.entrar('55555555-5555-5555-5555-555555555555');
select is((select count(*) from public.exercicios_prescritos)::int, 0, 'aluno não vê exercícios de outro aluno');
select throws_ok($$ insert into public.series_realizadas (exercicio_prescrito_id, numero_serie) values (current_setting('teste.exercicio')::uuid, 7) $$, '42501', null, 'aluno não registra no treino de outro aluno');
select pg_temp.sair();

-- ---------- Treinador do aluno ----------
select pg_temp.entrar('11111111-1111-1111-1111-111111111111');
select is((select count(*) from public.semanas)::int, 3, 'treinador vê também o rascunho');
update public.alunos set ativo = false where email_convite = 'aluno@exemplo.test';
select throws_ok($$ update public.semanas set publicada_em = now() where numero = 4 $$, 'P0001', 'Aluno desativado não recebe semanas novas.', 'desativado não recebe semana nova');
select pg_temp.sair();

-- ---------- Aluno desativado ----------
select pg_temp.entrar('22222222-2222-2222-2222-222222222222');
select is((select count(*) from public.semanas)::int, 2, 'desativado continua vendo o histórico');
select throws_ok($$ insert into public.series_realizadas (exercicio_prescrito_id, numero_serie, reps)
  select e.id, 2, 3 from public.exercicios_prescritos e where e.nome_original = 'Supino reto' $$, '42501', null, 'desativado não registra');
select pg_temp.sair();

select * from finish();
rollback;
