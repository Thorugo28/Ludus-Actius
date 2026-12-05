-- Testes do histórico e evolução (etapa 6, pgTAP). Rodar com: npx supabase test db
-- Usa os usuários do seed.sql + a semana de exemplo (supabase/dev/semana-de-exemplo.sql).
begin;
select plan(23);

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
create function pg_temp.cat(p_nome text) returns uuid language sql as $$
  select exercicio_id from public.exercicios_prescritos where nome_original = p_nome limit 1
$$;

select set_config('t.aluno', (select id::text from public.alunos where email_convite = 'aluno@exemplo.test'), true);
select set_config('t.dia1', (select d.id::text from public.dias d join public.semanas s on s.id = d.semana_id
  where s.aluno_id = current_setting('t.aluno')::uuid and s.numero = 3 and d.numero = 1), true);
select set_config('t.agachamento', (select id::text from public.exercicios where levantamento_base = 'agachamento'), true);

-- ---------- Nomes ----------
select is(private.nome_normalizado('  Agachamento.  '), 'agachamento', 'ponto final e espaços não contam');
select is(private.nome_normalizado('Flexão   Nórdica'), 'flexao nordica', 'acentos e espaços repetidos não contam');
select isnt(private.nome_normalizado('Agachamento livre'), private.nome_normalizado('Agachamento barra alta'),
  'variações com nome diferente continuam separadas');
select is((select count(*)::int from public.exercicios where levantamento_base is not null), 3,
  'catálogo começa com agachamento, supino e terra');
select is(pg_temp.cat('Agachamento'), current_setting('t.agachamento')::uuid, 'prescrição existente ligada ao catálogo');

-- Nova prescrição com nome trivialmente diferente cai no mesmo item.
insert into public.exercicios_prescritos (dia_id, posicao, nome_original)
values (current_setting('t.dia1')::uuid, 90, 'AGACHAMENTO.');
select is(pg_temp.cat('AGACHAMENTO.'), current_setting('t.agachamento')::uuid, 'trigger liga a prescrição nova pelo nome');

-- ---------- Catálogo pelo treinador ----------
select pg_temp.entrar('11111111-1111-1111-1111-111111111111');
select is(public.juntar_exercicios(array['Agachamento pausado'], 'Agachamento'), current_setting('t.agachamento')::uuid,
  'juntar num item existente mantém o id');
select is(pg_temp.cat('Agachamento pausado'), current_setting('t.agachamento')::uuid, 'nome juntado passa a contar como o item');

select set_config('t.supino_comp', public.juntar_exercicios(array['Supino Comp TNG'], 'Supino Comp TNG')::text, true);
select is(pg_temp.cat('Supino Comp TNG'), current_setting('t.supino_comp')::uuid, 'juntar só um nome cria o item');
select is((select levantamento_base from public.exercicios where id = current_setting('t.supino_comp')::uuid), null,
  'item novo sem levantamento base');

-- Marca como base do supino: tira do item "Supino" seed.
select lives_ok($$ select public.juntar_exercicios(array['Supino Comp TNG'], 'Supino Comp TNG', 'supino') $$,
  'troca o levantamento base');
select is((select string_agg(nome, ',') from public.exercicios where levantamento_base = 'supino'), 'Supino Comp TNG',
  'só um item por levantamento base');

-- Separar: tira o apelido e a prescrição volta a contar sozinha.
update public.exercicios set apelidos = array_remove(apelidos, 'agachamento pausado')
 where id = current_setting('t.agachamento')::uuid;
select is(pg_temp.cat('Agachamento pausado'), null, 'separar devolve o nome para o próprio grupo');

select throws_ok(
  $$ insert into public.exercicios (nome, apelidos) values ('Agachamento de novo', array['Agachamento']) $$,
  '23505', null, 'um nome não pode estar em dois itens do catálogo');

-- ---------- E1RM informado pelo treinador ----------
select lives_ok(format($$ insert into public.marcas_1rm (aluno_id, levantamento, carga_kg, reps, e1rm_kg, data, origem)
  values (%L, 'agachamento', 182.5, 1, 182.5, current_date, 'manual') $$, current_setting('t.aluno')),
  'treinador grava E1RM de cabeça');
select throws_ok(format($$ insert into public.marcas_1rm (aluno_id, levantamento, carga_kg, reps, e1rm_kg, data, origem)
  values (%L, 'agachamento', 150, 3, 170, current_date, 'manual') $$, current_setting('t.aluno')),
  '23514', null, 'marca manual é só o E1RM (carga = E1RM, 1 rep)');
select pg_temp.sair();

-- ---------- Aluno ----------
select pg_temp.entrar('22222222-2222-2222-2222-222222222222');
select is((select count(*)::int from public.marcas_1rm where origem = 'manual'), 1, 'aluno vê o E1RM informado pelo treinador');
select throws_ok(format($$ insert into public.marcas_1rm (aluno_id, levantamento, carga_kg, reps, e1rm_kg, origem)
  values (%L, 'supino', 200, 1, 200, 'manual') $$, current_setting('t.aluno')),
  '42501', null, 'aluno não grava E1RM');
select throws_ok($$ select public.juntar_exercicios(array['x'], 'Y') $$, '42501', null, 'aluno não edita o catálogo');
select throws_ok($$ insert into public.exercicios (nome) values ('Meu exercício') $$, '42501', null,
  'aluno não insere no catálogo');
select ok((select count(*) from public.exercicios_usados) > 0, 'aluno vê os nomes das próprias prescrições');
select pg_temp.sair();

-- ---------- Outro treinador ----------
insert into public.treinadores_autorizados (email) values ('outro.treinador@exemplo.test');
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data, created_at, updated_at) values
  ('00000000-0000-0000-0000-000000000000', '44444444-4444-4444-4444-444444444444', 'authenticated', 'authenticated', 'outro.treinador@exemplo.test', '{"name":"Outro"}', now(), now());
select pg_temp.entrar('44444444-4444-4444-4444-444444444444');
select ok((select count(*) from public.marcas_1rm) > 0, 'treinador comum vê as marcas de todos');
select throws_ok($$ insert into public.marcas_1rm (aluno_id, levantamento, carga_kg, reps, data, origem)
  select id, 'supino', 100, 1, current_date, 'calculado' from public.alunos where email_convite = 'aluno@exemplo.test' $$,
  '42501', null, 'treinador comum não grava marca em aluno de outro');
select pg_temp.sair();

select * from finish();
rollback;
