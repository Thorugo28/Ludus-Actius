-- =====================================================================
-- Ludus Actius · papéis: treinador mestre (admin), treinador e aluno
--
-- Pedido do Miguel (05/12/2026):
--  1. Uma conta pode ser treinador E aluno (o treinador que treina a si mesmo).
--  2. Admin ("treinador mestre"): vê e altera todos os alunos e cuida da lista
--     de treinadores. Treinador comum: VÊ o treino de todos os alunos, mas só
--     ALTERA (importar, prescrever, publicar, comentar, marcas) os alunos dos
--     quais é o responsável (alunos.treinador_id).
--
-- Dados existentes continuam valendo:
--  - Todo e-mail que já estava em treinadores_autorizados vira admin.
--  - alunos.treinador_id já é o responsável (quem cadastrou o aluno).
--
-- Fonte da verdade de quem é treinador/admin: treinadores_autorizados (pelo
-- e-mail do perfil). perfis.papel fica só como "papel principal" sincronizado
-- (treinador > aluno > nulo) para compatibilidade.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Lista de treinadores: admin + nome de exibição
-- ---------------------------------------------------------------------
alter table public.treinadores_autorizados
  add column admin boolean not null default false,
  add column nome text;

update public.treinadores_autorizados set admin = true;

comment on table public.treinadores_autorizados is
  'E-mails de treinador (admin = treinador mestre). Sem acesso direto pela API: use as funções listar/salvar/remover_treinador.';

-- ---------------------------------------------------------------------
-- Quem é quem (security definer para não cair em recursão de RLS)
-- ---------------------------------------------------------------------
create or replace function private.eh_treinador()
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
      from public.perfis p
      join public.treinadores_autorizados t on t.email = p.email
     where p.id = (select auth.uid())
  )
$$;

create function private.eh_admin()
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
      from public.perfis p
      join public.treinadores_autorizados t on t.email = p.email
     where p.id = (select auth.uid()) and t.admin
  )
$$;

-- Perfil é treinador hoje (para validar o responsável de um aluno).
create function private.perfil_eh_treinador(p_perfil uuid)
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
      from public.perfis p
      join public.treinadores_autorizados t on t.email = p.email
     where p.id = p_perfil
  )
$$;

-- Acesso a um aluno:
--   'treinador'      pode alterar (responsável ou admin)
--   'aluno'          o próprio aluno, ativo
--   'aluno_inativo'  o próprio aluno, desativado (só lê)
--   'leitor'         outro treinador: só lê
--   null             nada
-- O próprio aluno vem antes de 'leitor': o treinador que também é aluno de
-- outro treinador registra o treino dele como aluno.
create or replace function private.acesso_aluno(p_aluno uuid)
returns text
language sql stable security definer set search_path = '' as $$
  select case
           when (select private.eh_admin()) then 'treinador'
           when a.treinador_id = (select auth.uid()) and (select private.eh_treinador()) then 'treinador'
           when a.perfil_id = (select auth.uid()) and a.ativo then 'aluno'
           when a.perfil_id = (select auth.uid()) then 'aluno_inativo'
           when (select private.eh_treinador()) then 'leitor'
         end
    from public.alunos a
   where a.id = p_aluno
$$;

-- Semana: treinador (que altera ou só lê) vê o rascunho; o aluno, só a publicada.
create or replace function private.acesso_semana(p_semana uuid)
returns text
language sql stable security definer set search_path = '' as $$
  select case
           when acesso in ('treinador', 'leitor') then acesso
           when s.publicada_em is not null then acesso
         end
    from public.semanas s
   cross join lateral (select private.acesso_aluno(s.aluno_id) as acesso) x
   where s.id = p_semana
$$;

-- ---------------------------------------------------------------------
-- Papel principal sincronizado e convite que também liga treinador
-- ---------------------------------------------------------------------
create function private.recalcular_papel(p_perfil uuid)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.perfis p
     set papel = case
                   when private.perfil_eh_treinador(p.id) then 'treinador'
                   when exists (select 1 from public.alunos a where a.perfil_id = p.id) then 'aluno'
                 end
   where p.id = p_perfil;
end $$;

-- Antes: treinador saía cedo e nunca era ligado ao convite de aluno.
-- Agora liga o convite de qualquer um e depois acerta o papel.
create or replace function private.vincular_convite(p_perfil uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_email text;
begin
  select lower(btrim(email)) into v_email from public.perfis where id = p_perfil;
  if v_email is null then
    return;
  end if;

  update public.alunos
     set perfil_id = p_perfil
   where email_convite = v_email
     and perfil_id is null;

  perform private.recalcular_papel(p_perfil);
end $$;

-- Entrou/saiu da lista de treinadores: acerta o papel de quem já tem perfil.
create function private.ao_mudar_treinadores()
returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_perfil uuid;
begin
  for v_perfil in
    select p.id from public.perfis p where p.email in (new.email, old.email)
  loop
    perform private.recalcular_papel(v_perfil);
  end loop;
  return null;
end $$;

create trigger treinadores_recalcular_papel
  after insert or update or delete on public.treinadores_autorizados
  for each row execute function private.ao_mudar_treinadores();

-- Responsável do aluno tem que ser treinador.
create function private.validar_responsavel()
returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Quem não é treinador nem chega aqui com sucesso: deixa o RLS recusar (42501).
  if (select auth.uid()) is not null and not private.eh_treinador() then
    return new;
  end if;
  if not private.perfil_eh_treinador(new.treinador_id) then
    raise exception 'O responsável pelo aluno precisa ser um treinador.'
      using errcode = 'P0001', hint = 'RESPONSAVEL_INVALIDO';
  end if;
  return new;
end $$;

create trigger alunos_validar_responsavel
  before insert or update of treinador_id on public.alunos
  for each row execute function private.validar_responsavel();

-- Recomendações gravadas pela importação: quem é o responsável grava a geral
-- (vale para todos os alunos dele, como antes); admin importando aluno de outro
-- treinador grava a específica do aluno, sem mexer na geral do responsável.
create function private.aluno_das_recomendacoes(p_aluno uuid)
returns uuid
language sql stable security definer set search_path = '' as $$
  select case when a.treinador_id = (select auth.uid()) then null else a.id end
    from public.alunos a
   where a.id = p_aluno
$$;

do $$
declare
  v_def text := pg_get_functiondef('private.importar_planilha(uuid, text, jsonb, jsonb)'::regprocedure);
  v_novo text;
begin
  v_novo := replace(v_def,
    'where treinador_id = (select auth.uid()) and aluno_id is null and tipo = ''recomendacoes'';',
    'where treinador_id = (select auth.uid()) and aluno_id is not distinct from private.aluno_das_recomendacoes(p_aluno_id) and tipo = ''recomendacoes'';');
  v_novo := replace(v_novo,
    'values ((select auth.uid()), null, ''recomendacoes'', p_dados ->> ''recomendacoes'');',
    'values ((select auth.uid()), private.aluno_das_recomendacoes(p_aluno_id), ''recomendacoes'', p_dados ->> ''recomendacoes'');');
  if v_novo = v_def or position('aluno_das_recomendacoes(p_aluno_id), ''recomendacoes''' in v_novo) = 0 then
    raise exception 'importar_planilha: trecho das recomendações não encontrado';
  end if;
  execute v_novo;
end $$;

-- Recomendações que o aluno vê: a específica dele ou, sem ela, a geral do responsável.
create function public.recomendacoes_do_aluno(p_aluno_id uuid)
returns text
language sql stable security definer set search_path = '' as $$
  select c.conteudo
    from public.alunos a
    join public.conteudo_referencia c
      on c.tipo = 'recomendacoes'
     and (c.aluno_id = a.id or (c.aluno_id is null and c.treinador_id = a.treinador_id))
   where a.id = p_aluno_id
     and private.acesso_aluno(p_aluno_id) is not null
   order by (c.aluno_id is not null) desc, c.atualizado_em desc
   limit 1
$$;
comment on function public.recomendacoes_do_aluno is
  'Recomendações do aluno: a específica dele vence a geral do treinador responsável.';

-- ---------------------------------------------------------------------
-- O que o front precisa saber de quem entrou (agora com treinador/admin/aluno)
-- ---------------------------------------------------------------------
drop function public.meu_acesso();

create function public.meu_acesso()
returns table (
  perfil_id  uuid,
  nome       text,
  email      text,
  papel      text,
  aluno_id   uuid,
  ativo      boolean,
  treinador  boolean,
  admin      boolean
)
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    return;
  end if;
  perform private.vincular_convite(v_uid);
  return query
    select p.id,
           coalesce(nullif(t.nome, ''), nullif(a.nome, ''), p.nome),
           p.email,
           p.papel,
           a.id,
           a.ativo,
           t.email is not null,
           coalesce(t.admin, false)
      from public.perfis p
      left join public.alunos a on a.perfil_id = p.id
      left join public.treinadores_autorizados t on t.email = p.email
     where p.id = v_uid;
end $$;
comment on function public.meu_acesso() is
  'Papel e situação de quem está logado. papel = principal (treinador > aluno); nulo = acesso não liberado. aluno_id preenchido = também é aluno.';

revoke execute on function public.meu_acesso() from public, anon;
grant execute on function public.meu_acesso() to authenticated;

-- ---------------------------------------------------------------------
-- Gestão de treinadores (só admin)
-- ---------------------------------------------------------------------
create function public.listar_treinadores()
returns table (
  email      text,
  nome       text,
  admin      boolean,
  perfil_id  uuid,
  alunos     int,
  criado_em  timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.eh_admin() then
    raise exception 'Só o treinador mestre gerencia treinadores.' using errcode = '42501';
  end if;
  return query
    select t.email,
           coalesce(nullif(t.nome, ''), nullif(p.nome, ''), t.email),
           t.admin,
           p.id,
           (select count(*)::int from public.alunos a where p.id is not null and a.treinador_id = p.id),
           t.criado_em
      from public.treinadores_autorizados t
      left join public.perfis p on p.email = t.email
     order by t.admin desc, lower(coalesce(nullif(t.nome, ''), nullif(p.nome, ''), t.email));
end $$;

create function public.salvar_treinador(p_email text, p_nome text default null, p_admin boolean default false)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_meu   text;
begin
  if not private.eh_admin() then
    raise exception 'Só o treinador mestre gerencia treinadores.' using errcode = '42501';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'E-mail inválido.' using errcode = '22023';
  end if;
  select email into v_meu from public.perfis where id = (select auth.uid());
  if v_email = v_meu and not coalesce(p_admin, false) then
    raise exception 'Você não pode tirar o seu próprio acesso de treinador mestre.'
      using errcode = 'P0001', hint = 'ULTIMO_ADMIN';
  end if;

  insert into public.treinadores_autorizados (email, nome, admin)
  values (v_email, nullif(btrim(p_nome), ''), coalesce(p_admin, false))
  on conflict (email) do update
    set nome = excluded.nome,
        admin = excluded.admin;
end $$;

create function public.remover_treinador(p_email text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_meu   text;
begin
  if not private.eh_admin() then
    raise exception 'Só o treinador mestre gerencia treinadores.' using errcode = '42501';
  end if;
  select email into v_meu from public.perfis where id = (select auth.uid());
  if v_email = v_meu then
    raise exception 'Você não pode remover a si mesmo.' using errcode = 'P0001', hint = 'ULTIMO_ADMIN';
  end if;
  if exists (
    select 1 from public.alunos a join public.perfis p on p.id = a.treinador_id where p.email = v_email
  ) then
    raise exception 'Este treinador ainda é responsável por alunos. Passe os alunos para outro treinador antes.'
      using errcode = 'P0001', hint = 'TREINADOR_COM_ALUNOS';
  end if;
  delete from public.treinadores_autorizados where email = v_email;
end $$;

-- ---------------------------------------------------------------------
-- RLS: treinador comum lê tudo; altera só os alunos dele; admin altera tudo
-- ---------------------------------------------------------------------
drop policy perfis_ler on public.perfis;
create policy perfis_ler on public.perfis for select to authenticated
  using (
    id = (select auth.uid())
    or (select private.eh_treinador())
    or exists (
      select 1 from public.alunos a
       where a.perfil_id = perfis.id and a.treinador_id = (select auth.uid())
    )
  );

drop policy alunos_ler on public.alunos;
drop policy alunos_criar on public.alunos;
drop policy alunos_alterar on public.alunos;
drop policy alunos_excluir on public.alunos;

create policy alunos_ler on public.alunos for select to authenticated
  using (
    perfil_id = (select auth.uid())
    or treinador_id = (select auth.uid())
    or (select private.eh_treinador())
  );
-- Treinador comum cadastra aluno para si; admin cadastra para qualquer treinador.
create policy alunos_criar on public.alunos for insert to authenticated
  with check (
    (select private.eh_admin())
    or (treinador_id = (select auth.uid()) and (select private.eh_treinador()))
  );
-- Treinador comum não passa o aluno para outro (with check); só o admin troca o responsável.
create policy alunos_alterar on public.alunos for update to authenticated
  using (
    (select private.eh_admin())
    or (treinador_id = (select auth.uid()) and (select private.eh_treinador()))
  )
  with check (
    (select private.eh_admin())
    or (treinador_id = (select auth.uid()) and (select private.eh_treinador()))
  );
create policy alunos_excluir on public.alunos for delete to authenticated
  using (
    (select private.eh_admin())
    or (treinador_id = (select auth.uid()) and (select private.eh_treinador()))
  );

drop policy semanas_ler on public.semanas;
create policy semanas_ler on public.semanas for select to authenticated
  using (
    private.acesso_aluno(aluno_id) in ('treinador', 'leitor')
    or (publicada_em is not null and private.acesso_aluno(aluno_id) in ('aluno', 'aluno_inativo'))
  );

drop policy importacoes_treinador on public.importacoes;
create policy importacoes_ler on public.importacoes for select to authenticated
  using (private.acesso_aluno(aluno_id) in ('treinador', 'leitor'));
create policy importacoes_treinador on public.importacoes for all to authenticated
  using (private.acesso_aluno(aluno_id) = 'treinador')
  with check (private.acesso_aluno(aluno_id) = 'treinador');

drop policy conteudo_referencia_ler on public.conteudo_referencia;
create policy conteudo_referencia_ler on public.conteudo_referencia for select to authenticated
  using (
    treinador_id = (select auth.uid())
    or (select private.eh_treinador())
    or (aluno_id is null and treinador_id = (select private.meu_treinador()))
    or (aluno_id is not null and private.acesso_aluno(aluno_id) in ('aluno', 'aluno_inativo'))
  );

-- Nome de exibição do treinador (a view é security_invoker e não lê a lista).
create function private.nome_do_treinador(p_perfil uuid)
returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(nullif(t.nome, ''), nullif(p.nome, ''), p.email)
    from public.perfis p
    left join public.treinadores_autorizados t on t.email = p.email
   where p.id = p_perfil
$$;

-- ---------------------------------------------------------------------
-- Painel: responsável e "pode alterar" na lista de alunos
-- ---------------------------------------------------------------------
create or replace view public.alunos_painel
with (security_invoker = true) as
select
  a.id,
  a.nome,
  a.email_convite,
  a.categoria,
  a.peso_corporal,
  a.observacoes,
  a.ativo,
  a.desativado_em,
  a.criado_em,
  (a.perfil_id is not null) as vinculado,
  ult.ultimo_treino,
  coalesce(sf.qtd, 0)::int as semanas_sem_feedback,
  inc.ultimo_incomodo,
  sem.id as ultima_semana_id,
  sem.numero as ultima_semana_numero,
  a.treinador_id,
  private.nome_do_treinador(a.treinador_id) as treinador_nome,
  (private.acesso_aluno(a.id) = 'treinador') as pode_alterar
from public.alunos a
left join lateral (
  select max(r.registrado_em) as ultimo_treino
    from public.semanas s
    join public.dias d on d.semana_id = s.id
    join public.exercicios_prescritos e on e.dia_id = d.id
    join public.series_realizadas r on r.exercicio_prescrito_id = e.id
   where s.aluno_id = a.id
     and r.origem = 'portal'
) ult on true
left join lateral (
  select count(*) as qtd
    from public.semanas s
   where s.aluno_id = a.id
     and s.publicada_em is not null
     and s.publicada_em <= now() - interval '7 days'
     and not exists (
       select 1 from public.dias d join public.feedback_sessao f on f.dia_id = d.id
        where d.semana_id = s.id
     )
     and s.publicada_em > coalesce((
       select max(s2.publicada_em)
         from public.semanas s2
         join public.dias d2 on d2.semana_id = s2.id
         join public.feedback_sessao f2 on f2.dia_id = d2.id
        where s2.aluno_id = a.id
     ), '-infinity'::timestamptz)
) sf on true
left join lateral (
  select max(f.enviado_em) as ultimo_incomodo
    from public.semanas s
    join public.dias d on d.semana_id = s.id
    join public.feedback_sessao f on f.dia_id = d.id
   where s.aluno_id = a.id
     and f.incomodo
     and f.enviado_em >= now() - interval '14 days'
) inc on true
left join lateral (
  select s.id, s.numero
    from public.semanas s
   where s.aluno_id = a.id
     and s.publicada_em is not null
   order by s.publicada_em desc, s.numero desc
   limit 1
) sem on true;

comment on view public.alunos_painel is
  'Lista de alunos do painel com indicadores, responsável e se quem consulta pode alterar. security_invoker: respeita o RLS.';

-- ---------------------------------------------------------------------
-- Permissões das funções novas
-- ---------------------------------------------------------------------
revoke execute on all functions in schema private from anon, public;
grant execute on function private.eh_admin() to authenticated;
grant execute on function private.perfil_eh_treinador(uuid) to authenticated;
grant execute on function private.aluno_das_recomendacoes(uuid) to authenticated;
grant execute on function private.nome_do_treinador(uuid) to authenticated;
revoke execute on function private.recalcular_papel(uuid) from authenticated;
revoke execute on function private.ao_mudar_treinadores() from authenticated;
revoke execute on function private.validar_responsavel() from authenticated;

revoke execute on function public.recomendacoes_do_aluno(uuid) from public, anon;
revoke execute on function public.listar_treinadores() from public, anon;
revoke execute on function public.salvar_treinador(text, text, boolean) from public, anon;
revoke execute on function public.remover_treinador(text) from public, anon;
grant execute on function public.recomendacoes_do_aluno(uuid) to authenticated;
grant execute on function public.listar_treinadores() to authenticated;
grant execute on function public.salvar_treinador(text, text, boolean) to authenticated;
grant execute on function public.remover_treinador(text) to authenticated;
