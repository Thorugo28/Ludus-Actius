-- =====================================================================
-- Ludus Actius · etapa 6: histórico e evolução de 1RM
--
-- Decisões (respostas do Miguel às dúvidas 11 e 13, 04/12/2026):
--  - Cada nome de exercício conta separado no histórico ("Agachamento livre"
--    ≠ "Agachamento barra alta" ≠ "Agachamento máquina"). Só juntamos sozinhos
--    os nomes que diferem em maiúsculas, acentos, espaços ou pontuação no fim
--    ("Agachamento." = "agachamento"). O resto o treinador junta no catálogo
--    (`exercicios`: nome principal + apelidos).
--  - O vínculo exercicios_prescritos.exercicio_id é sempre derivado do nome:
--    trigger na prescrição e religação de tudo quando o catálogo muda.
--  - O item do catálogo marcado com levantamento_base (no máximo um por
--    levantamento) alimenta o E1RM estimado das séries na Evolução.
--  - E1RM "de cabeça": o treinador grava em marcas_1rm com origem 'manual'.
--    Ele vence o calculado (o cálculo é do front, em shared/utils/e1rm.ts).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Nome normalizado: agora também sem acento e sem pontuação no fim.
--    Espelha normalizarNomeExercicio() do front (shared/utils/nome-exercicio.ts).
-- ---------------------------------------------------------------------
create or replace function private.nome_normalizado(p text)
returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(
           btrim(regexp_replace(
             lower(regexp_replace(normalize(coalesce(p, ''), NFD), '[̀-ͯ]', '', 'g')),
             '\s+', ' ', 'g')),
           '[\s.,;:!?]+$', '')
$$;

-- ---------------------------------------------------------------------
-- 2. Catálogo de exercícios
-- ---------------------------------------------------------------------
alter table public.exercicios add column criado_em timestamptz not null default now();
comment on table public.exercicios is
  'Catálogo para juntar nomes no histórico. apelidos = outros nomes (normalizados) que contam como este.';
comment on column public.exercicios.levantamento_base is
  'Exercício que representa o levantamento na Evolução (E1RM estimado das séries). No máximo um por levantamento.';

create unique index exercicios_levantamento_base_unico
  on public.exercicios (levantamento_base) where levantamento_base is not null;

-- Nome limpo, nome_normalizado calculado, apelidos normalizados e sem repetir,
-- e um nome só pode estar em um item do catálogo.
create function private.exercicios_preparar() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.nome := btrim(regexp_replace(coalesce(new.nome, ''), '\s+', ' ', 'g'));
  new.nome_normalizado := private.nome_normalizado(new.nome);
  if new.nome_normalizado = '' then
    raise exception 'Informe o nome do exercício.' using errcode = '23514';
  end if;
  new.apelidos := coalesce((
    select array_agg(distinct n order by n)
      from unnest(coalesce(new.apelidos, '{}')) a
     cross join lateral (select private.nome_normalizado(a) as n) x
     where x.n <> '' and x.n <> new.nome_normalizado
  ), '{}');
  if exists (
    select 1 from public.exercicios e
     where e.id <> new.id
       and (e.nome_normalizado = any (new.apelidos)
            or new.nome_normalizado = any (e.apelidos)
            or e.apelidos && new.apelidos)
  ) then
    raise exception 'NOME_EM_OUTRO_EXERCICIO'
      using errcode = '23505', detail = 'Um dos nomes já está em outro exercício do catálogo.';
  end if;
  return new;
end $$;

create trigger exercicios_preparar before insert or update on public.exercicios
  for each row execute function private.exercicios_preparar();

-- Item do catálogo de um nome da planilha (pelo nome principal ou por um apelido).
create function private.exercicio_do_nome(p text)
returns uuid
language sql stable security definer set search_path = '' as $$
  select e.id
    from public.exercicios e
   cross join lateral (select private.nome_normalizado(p) as n) x
   where x.n <> '' and (e.nome_normalizado = x.n or x.n = any (e.apelidos))
   limit 1
$$;

-- A prescrição sempre aponta para o item do catálogo do seu nome (ou nenhum).
create function private.exercicios_prescritos_vincular() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.exercicio_id := private.exercicio_do_nome(new.nome_original);
  return new;
end $$;

create trigger exercicios_prescritos_vincular
  before insert or update of nome_original, exercicio_id on public.exercicios_prescritos
  for each row execute function private.exercicios_prescritos_vincular();

-- Catálogo mudou: religa todas as prescrições. security definer porque o
-- catálogo vale para todos os alunos (o RLS já limita quem escreve nele).
create function private.religar_exercicios() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.exercicios_prescritos ep
     set exercicio_id = x.novo
    from (select id, private.exercicio_do_nome(nome_original) as novo
            from public.exercicios_prescritos) x
   where ep.id = x.id and ep.exercicio_id is distinct from x.novo;
  return null;
end $$;

create trigger exercicios_religar
  after insert or update or delete on public.exercicios
  for each statement execute function private.religar_exercicios();

-- Pontos de partida: os três levantamentos com os nomes que a planilha já usa.
-- O treinador renomeia, junta e troca no painel (Exercícios).
insert into public.exercicios (nome, levantamento_base) values
  ('Agachamento', 'agachamento'),
  ('Supino', 'supino'),
  ('Levantamento terra', 'terra')
on conflict do nothing;

-- Nomes que aparecem nas prescrições, para a tela de catálogo. security_invoker:
-- o treinador só enxerga as prescrições dos alunos dele.
create view public.exercicios_usados
with (security_invoker = true) as
select
  private.nome_normalizado(ep.nome_original) as nome_normalizado,
  mode() within group (order by btrim(ep.nome_original)) as nome,
  ep.exercicio_id,
  count(*)::int as ocorrencias,
  count(distinct s.aluno_id)::int as alunos,
  max(coalesce(s.data_inicio, s.criado_em::date)) as ultimo_uso
from public.exercicios_prescritos ep
join public.dias d on d.id = ep.dia_id
join public.semanas s on s.id = d.semana_id
where private.nome_normalizado(ep.nome_original) not in ('', 'descanso')
group by 1, 3;

-- Junta nomes num item do catálogo (cria, se preciso). O item cujo nome
-- principal é p_nome_principal é mantido (o id não muda); os outros itens
-- envolvidos somem e seus nomes viram apelidos. p_levantamento_base nulo
-- mantém o que já havia; informado, tira a marca de qualquer outro item.
create function public.juntar_exercicios(
  p_nomes text[],
  p_nome_principal text,
  p_levantamento_base text default null
)
returns uuid
language plpgsql set search_path = '' as $$
declare
  v_principal text := private.nome_normalizado(p_nome_principal);
  v_nomes text[];
  v_ids uuid[];
  v_manter uuid;
  v_todos text[];
  v_base text;
begin
  if not private.eh_treinador() then
    raise exception 'Só o treinador edita o catálogo.' using errcode = '42501';
  end if;
  if v_principal = '' then
    raise exception 'Informe o nome principal.' using errcode = '23514';
  end if;
  if p_levantamento_base is not null and p_levantamento_base not in ('agachamento', 'supino', 'terra') then
    raise exception 'Levantamento inválido.' using errcode = '23514';
  end if;

  select array_agg(distinct n) into v_nomes
    from (select private.nome_normalizado(x) as n from unnest(coalesce(p_nomes, '{}') || p_nome_principal) x) y
   where n <> '';

  select array_agg(id) into v_ids
    from public.exercicios
   where nome_normalizado = any (v_nomes) or apelidos && v_nomes;

  select array_agg(distinct n) into v_todos
    from (
      select unnest(v_nomes) as n
      union select nome_normalizado from public.exercicios where id = any (coalesce(v_ids, '{}'))
      union select unnest(apelidos) from public.exercicios where id = any (coalesce(v_ids, '{}'))
    ) t;

  select id into v_manter from public.exercicios
   where id = any (coalesce(v_ids, '{}')) and nome_normalizado = v_principal;

  v_base := coalesce(p_levantamento_base, (
    select levantamento_base from public.exercicios
     where id = any (coalesce(v_ids, '{}')) and levantamento_base is not null
     order by (id = v_manter) desc nulls last, criado_em
     limit 1));

  delete from public.exercicios where id = any (coalesce(v_ids, '{}')) and id is distinct from v_manter;
  if v_base is not null then
    update public.exercicios set levantamento_base = null
     where levantamento_base = v_base and id is distinct from v_manter;
  end if;

  if v_manter is null then
    insert into public.exercicios (nome, apelidos, levantamento_base)
    values (p_nome_principal, array_remove(v_todos, v_principal), v_base)
    returning id into v_manter;
  else
    update public.exercicios
       set nome = p_nome_principal,
           apelidos = array_remove(v_todos, v_principal),
           levantamento_base = v_base
     where id = v_manter;
  end if;
  return v_manter;
end $$;

-- ---------------------------------------------------------------------
-- 3. Marcas de E1RM: origem 'manual' (o treinador informa "de cabeça")
-- ---------------------------------------------------------------------
alter table public.marcas_1rm drop constraint marcas_1rm_origem_check;
alter table public.marcas_1rm add constraint marcas_1rm_origem_check
  check (origem in ('manual', 'cabecalho', 'calculado', 'treino', 'competicao'));
alter table public.marcas_1rm add column observacao text;
alter table public.marcas_1rm add column registrado_por uuid
  references public.perfis (id) on delete set null default auth.uid();
alter table public.marcas_1rm add constraint marcas_1rm_manual_valido
  check (origem <> 'manual' or (e1rm_kg > 0 and e1rm_kg < 1000 and carga_kg = e1rm_kg and reps = 1));
comment on column public.marcas_1rm.origem is
  'manual = informado pelo treinador no painel (vale mais que o calculado); cabecalho = E1RM da planilha.';

-- ---------------------------------------------------------------------
-- 4. Liga o que já existe ao catálogo (nova normalização + pontos de partida)
-- ---------------------------------------------------------------------
update public.exercicios_prescritos ep
   set exercicio_id = x.novo
  from (select id, private.exercicio_do_nome(nome_original) as novo from public.exercicios_prescritos) x
 where ep.id = x.id and ep.exercicio_id is distinct from x.novo;

-- ---------------------------------------------------------------------
-- 5. Permissões
-- ---------------------------------------------------------------------
revoke execute on function private.exercicios_preparar() from public, anon, authenticated;
revoke execute on function private.exercicios_prescritos_vincular() from public, anon, authenticated;
revoke execute on function private.religar_exercicios() from public, anon, authenticated;
revoke execute on function private.exercicio_do_nome(text) from public, anon;
grant execute on function private.exercicio_do_nome(text) to authenticated;

revoke all on public.exercicios_usados from anon, authenticated;
grant select on public.exercicios_usados to authenticated;
grant select on public.exercicios_usados to service_role;

revoke execute on function public.juntar_exercicios(text[], text, text) from public, anon;
grant execute on function public.juntar_exercicios(text[], text, text) to authenticated;
