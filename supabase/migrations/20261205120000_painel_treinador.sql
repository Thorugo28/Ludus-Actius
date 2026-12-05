-- =====================================================================
-- Ludus Actius · etapa 5: painel do treinador
--
-- Resumo da lista de alunos (último treino, semanas sem feedback, incômodo),
-- numa view com security_invoker: quem consulta passa pelo RLS das tabelas,
-- então o treinador só vê os alunos dele e o aluno, no máximo, a própria linha.
-- O resto do painel (convite, desativar, comentário do dia, ajuste da prescrição,
-- publicar) usa as tabelas direto, com as políticas da etapa 3.
-- =====================================================================

create view public.alunos_painel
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
  -- O aluno já entrou com o Google pelo menos uma vez (convite aceito).
  (a.perfil_id is not null) as vinculado,
  ult.ultimo_treino,
  coalesce(sf.qtd, 0)::int as semanas_sem_feedback,
  inc.ultimo_incomodo,
  sem.id as ultima_semana_id,
  sem.numero as ultima_semana_numero
from public.alunos a
-- Último registro feito pelo aluno no portal (o histórico importado da planilha não conta).
left join lateral (
  select max(r.registrado_em) as ultimo_treino
    from public.semanas s
    join public.dias d on d.semana_id = s.id
    join public.exercicios_prescritos e on e.dia_id = d.id
    join public.series_realizadas r on r.exercicio_prescrito_id = e.id
   where s.aluno_id = a.id
     and r.origem = 'portal'
) ult on true
-- Semanas publicadas há mais de 7 dias, sem nenhum feedback, depois da última
-- semana que teve feedback (sequência atual sem resposta).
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
-- Incômodo = Sim nos últimos 14 dias.
left join lateral (
  select max(f.enviado_em) as ultimo_incomodo
    from public.semanas s
    join public.dias d on d.semana_id = s.id
    join public.feedback_sessao f on f.dia_id = d.id
   where s.aluno_id = a.id
     and f.incomodo
     and f.enviado_em >= now() - interval '14 days'
) inc on true
-- Semana publicada mais recente (atalho na lista).
left join lateral (
  select s.id, s.numero
    from public.semanas s
   where s.aluno_id = a.id
     and s.publicada_em is not null
   order by s.publicada_em desc, s.numero desc
   limit 1
) sem on true;

comment on view public.alunos_painel is
  'Lista de alunos do painel com indicadores. security_invoker: respeita o RLS de alunos/semanas/dias/feedback.';

revoke all on public.alunos_painel from anon, authenticated;
grant select on public.alunos_painel to authenticated;
grant select on public.alunos_painel to service_role;
