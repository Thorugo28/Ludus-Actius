-- =====================================================================
-- Ludus Actius · etapa 3 · 2/3: login, convites e regras de negócio no banco
--
-- Fluxo:
--  1. O treinador cadastra o aluno (alunos.email_convite = e-mail Google).
--  2. No 1º login Google, o Auth cria o usuário. Antes disso o hook
--     private.hook_antes_de_criar_usuario recusa quem não foi convidado
--     (ligar em Authentication > Hooks; ver docs/supabase/passo-a-passo.md).
--  3. O trigger em auth.users cria o perfil e liga o convite (alunos.perfil_id).
--  4. O front chama public.meu_acesso() para saber papel e situação.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Convite → papel
-- ---------------------------------------------------------------------

-- Liga o perfil ao convite pendente com o mesmo e-mail e define o papel.
-- Idempotente: pode rodar no trigger do Auth, no cadastro do aluno e em meu_acesso().
create function private.vincular_convite(p_perfil uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_email text;
begin
  select lower(btrim(email)) into v_email from public.perfis where id = p_perfil;
  if v_email is null then
    return;
  end if;

  if exists (select 1 from public.treinadores_autorizados t where t.email = v_email) then
    update public.perfis set papel = 'treinador' where id = p_perfil and papel is distinct from 'treinador';
    return;
  end if;

  update public.alunos
     set perfil_id = p_perfil
   where email_convite = v_email
     and perfil_id is null;

  if exists (select 1 from public.alunos a where a.perfil_id = p_perfil) then
    update public.perfis set papel = 'aluno' where id = p_perfil and papel is null;
  end if;
end $$;

-- Perfil criado no 1º login (qualquer provedor; na prática só Google).
create function private.criar_perfil_no_primeiro_login()
returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfis (id, nome, email, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    lower(coalesce(new.email, '')),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;

  perform private.vincular_convite(new.id);
  return new;
end $$;

create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function private.criar_perfil_no_primeiro_login();

-- Convite feito depois de a pessoa já ter tentado entrar: liga na hora.
create function private.vincular_ao_convidar()
returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_perfil uuid;
begin
  if new.perfil_id is null then
    select p.id into v_perfil from public.perfis p where p.email = new.email_convite;
    if v_perfil is not null then
      perform private.vincular_convite(v_perfil);
    end if;
  end if;
  return null;
end $$;

create trigger alunos_vincular_convite
  after insert or update of email_convite on public.alunos
  for each row execute function private.vincular_ao_convidar();

-- ---------------------------------------------------------------------
-- Hook "Before User Created": só cria usuário convidado (aluno) ou treinador autorizado.
-- Opcional: sem ele, o não convidado entra mas fica sem papel e o front mostra
-- "acesso não liberado". Com ele, o usuário nem chega a ser criado.
-- ---------------------------------------------------------------------
create function private.hook_antes_de_criar_usuario(event jsonb)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(btrim(coalesce(event -> 'user' ->> 'email', '')));
begin
  if v_email <> '' and (
       exists (select 1 from public.alunos a where a.email_convite = v_email)
    or exists (select 1 from public.treinadores_autorizados t where t.email = v_email)
  ) then
    return '{}'::jsonb;
  end if;

  return jsonb_build_object(
    'error', jsonb_build_object(
      'http_code', 403,
      'message', 'Acesso não liberado: este e-mail não tem convite do treinador.'
    )
  );
end $$;

grant usage on schema private to supabase_auth_admin;
grant execute on function private.hook_antes_de_criar_usuario(jsonb) to supabase_auth_admin;
revoke execute on function private.hook_antes_de_criar_usuario(jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- O que o front precisa saber de quem entrou
-- ---------------------------------------------------------------------
create function public.meu_acesso()
returns table (
  perfil_id  uuid,
  nome       text,
  email      text,
  papel      text,
  aluno_id   uuid,
  ativo      boolean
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
    select p.id, coalesce(nullif(a.nome, ''), p.nome), p.email, p.papel, a.id, a.ativo
      from public.perfis p
      left join public.alunos a on a.perfil_id = p.id
     where p.id = v_uid;
end $$;
comment on function public.meu_acesso() is 'Papel e situação de quem está logado. papel nulo = acesso não liberado.';

-- ---------------------------------------------------------------------
-- Desativação: aluno inativo não recebe semana nova (regra do banco, etapa 3)
-- ---------------------------------------------------------------------
create function private.bloquear_semana_de_aluno_inativo()
returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.publicada_em is not null
     and (tg_op = 'INSERT' or old.publicada_em is null)
     and exists (select 1 from public.alunos a where a.id = new.aluno_id and not a.ativo) then
    raise exception 'Aluno desativado não recebe semanas novas.'
      using errcode = 'P0001', hint = 'ALUNO_INATIVO';
  end if;
  return new;
end $$;

create trigger semanas_aluno_inativo
  before insert or update of publicada_em on public.semanas
  for each row execute function private.bloquear_semana_de_aluno_inativo();

-- Marca a data da desativação (e limpa ao reativar).
create function private.marcar_desativacao()
returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.ativo is distinct from old.ativo then
    new.desativado_em := case when new.ativo then null else now() end;
  end if;
  return new;
end $$;

create trigger alunos_marcar_desativacao
  before update of ativo on public.alunos
  for each row execute function private.marcar_desativacao();

-- Trocar o e-mail do convite desfaz o vínculo: a nova conta Google se liga no próximo login.
create function private.desfazer_vinculo_ao_trocar_email()
returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.email_convite is distinct from old.email_convite then
    new.perfil_id := null;
  end if;
  return new;
end $$;

create trigger alunos_trocar_email
  before update of email_convite on public.alunos
  for each row execute function private.desfazer_vinculo_ao_trocar_email();

-- feedback_sessao.enviado_em sempre com a hora do servidor.
create function private.carimbar_feedback()
returns trigger
language plpgsql set search_path = '' as $$
begin
  new.enviado_em := now();
  return new;
end $$;

create trigger feedback_sessao_enviado_em
  before insert or update on public.feedback_sessao
  for each row execute function private.carimbar_feedback();
