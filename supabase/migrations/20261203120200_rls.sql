-- =====================================================================
-- Ludus Actius · etapa 3 · 3/3: permissões (GRANT) e RLS
--
-- Regras (roadmap, etapa 3):
--  - Treinador: lê e escreve tudo dos SEUS alunos (alunos.treinador_id = ele).
--  - Aluno convidado: lê só o que é seu, e só semanas publicadas.
--    Escreve só em series_realizadas, feedback_sessao e, pela função
--    registrar_exercicio, em intervalo_texto / nao_feito.
--  - Aluno desativado: continua lendo o histórico, mas não escreve.
--  - Quem não foi convidado (papel nulo): não vê nada.
--  - anon (sem login): nada. O projeto tem "auto grant" desligado, então
--    toda permissão de API está explícita aqui.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Funções de acesso (security definer para não cair em recursão de RLS)
-- Retornam: 'treinador' | 'aluno' | 'aluno_inativo' | null
-- ---------------------------------------------------------------------
create function private.acesso_aluno(p_aluno uuid)
returns text
language sql stable security definer set search_path = '' as $$
  select case
           when a.treinador_id = (select auth.uid()) then 'treinador'
           when a.perfil_id = (select auth.uid()) and a.ativo then 'aluno'
           when a.perfil_id = (select auth.uid()) then 'aluno_inativo'
         end
    from public.alunos a
   where a.id = p_aluno
$$;

-- Semana: o aluno só enxerga a semana publicada.
create function private.acesso_semana(p_semana uuid)
returns text
language sql stable security definer set search_path = '' as $$
  select case
           when acesso = 'treinador' then acesso
           when s.publicada_em is not null then acesso
         end
    from public.semanas s
   cross join lateral (select private.acesso_aluno(s.aluno_id) as acesso) x
   where s.id = p_semana
$$;

create function private.acesso_dia(p_dia uuid)
returns text
language sql stable security definer set search_path = '' as $$
  select private.acesso_semana(d.semana_id) from public.dias d where d.id = p_dia
$$;

create function private.acesso_exercicio(p_exercicio uuid)
returns text
language sql stable security definer set search_path = '' as $$
  select private.acesso_dia(e.dia_id) from public.exercicios_prescritos e where e.id = p_exercicio
$$;

create function private.acesso_ciclo(p_ciclo uuid)
returns text
language sql stable security definer set search_path = '' as $$
  select private.acesso_aluno(c.aluno_id) from public.ciclos c where c.id = p_ciclo
$$;

create function private.acesso_competicao(p_competicao uuid)
returns text
language sql stable security definer set search_path = '' as $$
  select private.acesso_aluno(c.aluno_id) from public.competicoes c where c.id = p_competicao
$$;

create function private.eh_treinador()
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis p where p.id = (select auth.uid()) and p.papel = 'treinador')
$$;

-- Treinador do aluno logado (para conteúdo de referência geral).
create function private.meu_treinador()
returns uuid
language sql stable security definer set search_path = '' as $$
  select a.treinador_id from public.alunos a where a.perfil_id = (select auth.uid())
$$;

grant usage on schema private to authenticated;
grant execute on all functions in schema private to authenticated;
revoke execute on function private.hook_antes_de_criar_usuario(jsonb) from authenticated;
revoke execute on all functions in schema private from anon, public;

-- ---------------------------------------------------------------------
-- GRANTs: só authenticated e service_role. Nada para anon.
-- ---------------------------------------------------------------------
-- Garante o estado limpo mesmo em projeto antigo (ou local) que ainda dá
-- permissão automática em tabela nova.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant select, insert, update, delete on
  public.alunos, public.ciclos, public.importacoes, public.semanas, public.dias,
  public.exercicios, public.exercicios_prescritos, public.series_realizadas,
  public.feedback_sessao, public.marcas_1rm, public.competicoes, public.competicao_pedidas,
  public.competicao_resultados, public.volume_planejado, public.conteudo_referencia
  to authenticated;
grant select on public.perfis to authenticated;
-- treinadores_autorizados: nenhum acesso pela API (só SQL Editor / service_role).

grant all on all tables in schema public to service_role;

revoke execute on function public.meu_acesso() from public, anon;
grant execute on function public.meu_acesso() to authenticated;

-- ---------------------------------------------------------------------
-- RLS em todas as tabelas
-- ---------------------------------------------------------------------
alter table public.perfis                  enable row level security;
alter table public.treinadores_autorizados enable row level security;
alter table public.alunos                  enable row level security;
alter table public.ciclos                  enable row level security;
alter table public.importacoes             enable row level security;
alter table public.semanas                 enable row level security;
alter table public.dias                    enable row level security;
alter table public.exercicios              enable row level security;
alter table public.exercicios_prescritos   enable row level security;
alter table public.series_realizadas       enable row level security;
alter table public.feedback_sessao         enable row level security;
alter table public.marcas_1rm              enable row level security;
alter table public.competicoes             enable row level security;
alter table public.competicao_pedidas      enable row level security;
alter table public.competicao_resultados   enable row level security;
alter table public.volume_planejado        enable row level security;
alter table public.conteudo_referencia     enable row level security;

-- perfis: cada um vê o seu; o treinador vê o dos seus alunos. Escrita só por trigger.
create policy perfis_ler on public.perfis for select to authenticated
  using (
    id = (select auth.uid())
    or exists (
      select 1 from public.alunos a
       where a.perfil_id = perfis.id and a.treinador_id = (select auth.uid())
    )
  );

-- alunos: treinador gerencia os seus; aluno lê a própria linha.
create policy alunos_ler on public.alunos for select to authenticated
  using (treinador_id = (select auth.uid()) or perfil_id = (select auth.uid()));
create policy alunos_criar on public.alunos for insert to authenticated
  with check (treinador_id = (select auth.uid()) and (select private.eh_treinador()));
create policy alunos_alterar on public.alunos for update to authenticated
  using (treinador_id = (select auth.uid()))
  with check (treinador_id = (select auth.uid()));
create policy alunos_excluir on public.alunos for delete to authenticated
  using (treinador_id = (select auth.uid()));

-- Tabelas penduradas no aluno: treinador escreve; aluno (ativo ou não) lê.
create policy ciclos_ler on public.ciclos for select to authenticated
  using (private.acesso_aluno(aluno_id) is not null);
create policy ciclos_treinador on public.ciclos for all to authenticated
  using (private.acesso_aluno(aluno_id) = 'treinador')
  with check (private.acesso_aluno(aluno_id) = 'treinador');

create policy marcas_1rm_ler on public.marcas_1rm for select to authenticated
  using (private.acesso_aluno(aluno_id) is not null);
create policy marcas_1rm_treinador on public.marcas_1rm for all to authenticated
  using (private.acesso_aluno(aluno_id) = 'treinador')
  with check (private.acesso_aluno(aluno_id) = 'treinador');

create policy competicoes_ler on public.competicoes for select to authenticated
  using (private.acesso_aluno(aluno_id) is not null);
create policy competicoes_treinador on public.competicoes for all to authenticated
  using (private.acesso_aluno(aluno_id) = 'treinador')
  with check (private.acesso_aluno(aluno_id) = 'treinador');

create policy competicao_pedidas_ler on public.competicao_pedidas for select to authenticated
  using (private.acesso_competicao(competicao_id) is not null);
create policy competicao_pedidas_treinador on public.competicao_pedidas for all to authenticated
  using (private.acesso_competicao(competicao_id) = 'treinador')
  with check (private.acesso_competicao(competicao_id) = 'treinador');

create policy competicao_resultados_ler on public.competicao_resultados for select to authenticated
  using (private.acesso_competicao(competicao_id) is not null);
create policy competicao_resultados_treinador on public.competicao_resultados for all to authenticated
  using (private.acesso_competicao(competicao_id) = 'treinador')
  with check (private.acesso_competicao(competicao_id) = 'treinador');

create policy volume_planejado_ler on public.volume_planejado for select to authenticated
  using (private.acesso_ciclo(ciclo_id) is not null);
create policy volume_planejado_treinador on public.volume_planejado for all to authenticated
  using (private.acesso_ciclo(ciclo_id) = 'treinador')
  with check (private.acesso_ciclo(ciclo_id) = 'treinador');

-- importacoes: só o treinador (auditoria da planilha).
create policy importacoes_treinador on public.importacoes for all to authenticated
  using (private.acesso_aluno(aluno_id) = 'treinador')
  with check (private.acesso_aluno(aluno_id) = 'treinador');

-- semanas / dias / exercícios prescritos: aluno lê só o que está publicado.
create policy semanas_ler on public.semanas for select to authenticated
  using (
    private.acesso_aluno(aluno_id) = 'treinador'
    or (publicada_em is not null and private.acesso_aluno(aluno_id) in ('aluno', 'aluno_inativo'))
  );
create policy semanas_treinador on public.semanas for all to authenticated
  using (private.acesso_aluno(aluno_id) = 'treinador')
  with check (private.acesso_aluno(aluno_id) = 'treinador');

create policy dias_ler on public.dias for select to authenticated
  using (private.acesso_semana(semana_id) is not null);
create policy dias_treinador on public.dias for all to authenticated
  using (private.acesso_semana(semana_id) = 'treinador')
  with check (private.acesso_semana(semana_id) = 'treinador');

create policy exercicios_prescritos_ler on public.exercicios_prescritos for select to authenticated
  using (private.acesso_dia(dia_id) is not null);
create policy exercicios_prescritos_treinador on public.exercicios_prescritos for all to authenticated
  using (private.acesso_dia(dia_id) = 'treinador')
  with check (private.acesso_dia(dia_id) = 'treinador');

-- Registro do aluno: treinador e aluno ATIVO escrevem; inativo só lê.
create policy series_realizadas_ler on public.series_realizadas for select to authenticated
  using (private.acesso_exercicio(exercicio_prescrito_id) is not null);
create policy series_realizadas_escrever on public.series_realizadas for all to authenticated
  using (private.acesso_exercicio(exercicio_prescrito_id) in ('treinador', 'aluno'))
  with check (private.acesso_exercicio(exercicio_prescrito_id) in ('treinador', 'aluno'));

create policy feedback_sessao_ler on public.feedback_sessao for select to authenticated
  using (private.acesso_dia(dia_id) is not null);
create policy feedback_sessao_escrever on public.feedback_sessao for all to authenticated
  using (private.acesso_dia(dia_id) in ('treinador', 'aluno'))
  with check (private.acesso_dia(dia_id) in ('treinador', 'aluno'));

-- Catálogo de exercícios: todo usuário com papel lê; só treinador escreve.
create policy exercicios_ler on public.exercicios for select to authenticated
  using ((select private.eh_treinador()) or (select private.meu_treinador()) is not null);
create policy exercicios_treinador on public.exercicios for all to authenticated
  using ((select private.eh_treinador()))
  with check ((select private.eh_treinador()));

-- Conteúdo de referência: o treinador gerencia o seu; o aluno lê o geral do
-- seu treinador e o específico dele.
create policy conteudo_referencia_ler on public.conteudo_referencia for select to authenticated
  using (
    treinador_id = (select auth.uid())
    or (aluno_id is null and treinador_id = (select private.meu_treinador()))
    or (aluno_id is not null and private.acesso_aluno(aluno_id) in ('aluno', 'aluno_inativo'))
  );
create policy conteudo_referencia_treinador on public.conteudo_referencia for all to authenticated
  using (treinador_id = (select auth.uid()) and (select private.eh_treinador()))
  with check (
    treinador_id = (select auth.uid()) and (select private.eh_treinador())
    and (aluno_id is null or private.acesso_aluno(aluno_id) = 'treinador')
  );

-- treinadores_autorizados: RLS ligado e nenhuma política = fechado para a API.

-- ---------------------------------------------------------------------
-- Escrita do aluno em exercicios_prescritos (só 2 colunas), via função
-- ---------------------------------------------------------------------
create function public.registrar_exercicio(
  p_exercicio_prescrito_id uuid,
  p_nao_feito boolean default null,
  p_intervalo_texto text default null,
  p_alterar_intervalo boolean default false
)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if private.acesso_exercicio(p_exercicio_prescrito_id) is distinct from 'aluno'
     and private.acesso_exercicio(p_exercicio_prescrito_id) is distinct from 'treinador' then
    raise exception 'Sem permissão para registrar neste exercício.' using errcode = '42501';
  end if;

  update public.exercicios_prescritos
     set nao_feito       = coalesce(p_nao_feito, nao_feito),
         intervalo_texto = case when p_alterar_intervalo then nullif(btrim(p_intervalo_texto), '') else intervalo_texto end
   where id = p_exercicio_prescrito_id;
end $$;
comment on function public.registrar_exercicio is 'Aluno marca "não fiz" e anota o intervalo sem poder mexer no resto da prescrição.';

revoke execute on function public.registrar_exercicio(uuid, boolean, text, boolean) from public, anon;
grant execute on function public.registrar_exercicio(uuid, boolean, text, boolean) to authenticated;
