-- =====================================================================
-- Ludus Actius · etapa 3 · 1/3: tabelas
-- Modelo de dados da especificação (docs/especificacao-planilha-v2-modelo-de-dados.md).
-- Convenções: nomes em pt-BR e snake_case; todo campo de texto livre da planilha
-- tem o par valor interpretado + texto original (carga_kg + carga_texto).
-- Segurança (RLS) e acesso ficam nas migrations seguintes.
-- =====================================================================

-- Funções auxiliares que NÃO fazem parte da API ficam neste schema (não exposto no Data API).
create schema if not exists private;

-- ---------------------------------------------------------------------
-- Pessoas e acesso
-- ---------------------------------------------------------------------

-- Um perfil por usuário do Supabase Auth, criado por trigger no primeiro login.
-- papel nulo = entrou com Google, mas não é treinador nem aluno convidado.
create table public.perfis (
  id          uuid primary key references auth.users (id) on delete cascade,
  nome        text not null default '',
  email       text not null,
  papel       text check (papel in ('treinador', 'aluno')),
  avatar_url  text,
  criado_em   timestamptz not null default now()
);
comment on table public.perfis is 'Um por usuário do Auth. Papel definido pelo convite (aluno) ou pela lista de treinadores.';

-- Lista de e-mails Google que entram como treinador. Preenchida à mão pelo SQL Editor
-- (nunca versionar e-mails reais nas migrations).
create table public.treinadores_autorizados (
  email      text primary key check (email = lower(btrim(email))),
  criado_em  timestamptz not null default now()
);
comment on table public.treinadores_autorizados is 'E-mails que viram treinador no primeiro login. Sem acesso pela API.';

create table public.alunos (
  id              uuid primary key default gen_random_uuid(),
  treinador_id    uuid not null references public.perfis (id) default auth.uid(),
  perfil_id       uuid unique references public.perfis (id) on delete set null,
  nome            text not null check (btrim(nome) <> ''),
  email_convite   text not null unique check (email_convite = lower(btrim(email_convite)) and email_convite like '%_@_%'),
  categoria       text,
  peso_corporal   numeric(5, 2),
  ativo           boolean not null default true,
  desativado_em   timestamptz,
  observacoes     text,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);
comment on table public.alunos is 'Convite = linha aqui com o e-mail Google. O vínculo (perfil_id) acontece no 1º login.';
comment on column public.alunos.ativo is 'false = desativado: entra e vê o histórico, mas não recebe semanas novas nem registra.';
create index alunos_treinador_idx on public.alunos (treinador_id);

-- ---------------------------------------------------------------------
-- Planejamento (vem da planilha)
-- ---------------------------------------------------------------------

create table public.ciclos (
  id             uuid primary key default gen_random_uuid(),
  aluno_id       uuid not null references public.alunos (id) on delete cascade,
  nome           text,
  objetivos      text,
  fase           text,
  total_semanas  smallint check (total_semanas > 0),
  data_inicio    date,
  data_fim       date,
  criado_em      timestamptz not null default now()
);
create index ciclos_aluno_idx on public.ciclos (aluno_id);

create table public.importacoes (
  id               uuid primary key default gen_random_uuid(),
  aluno_id         uuid not null references public.alunos (id) on delete cascade,
  arquivo_nome     text not null,
  versao_template  text not null default 'v2',
  enviado_por      uuid references public.perfis (id) on delete set null default auth.uid(),
  status           text not null default 'previa' check (status in ('previa', 'aplicada', 'descartada')),
  relatorio        jsonb,
  bruto            jsonb,
  criado_em        timestamptz not null default now()
);
create index importacoes_aluno_idx on public.importacoes (aluno_id);

create table public.semanas (
  id             uuid primary key default gen_random_uuid(),
  aluno_id       uuid not null references public.alunos (id) on delete cascade,
  ciclo_id       uuid references public.ciclos (id) on delete set null,
  numero         smallint not null check (numero >= 0),
  rotulo_aba     text,
  data_inicio    date,
  periodo        text,
  -- nula = rascunho do treinador; o aluno só vê semanas publicadas.
  publicada_em   timestamptz,
  importacao_id  uuid references public.importacoes (id) on delete set null,
  criado_em      timestamptz not null default now()
);
create index semanas_aluno_idx on public.semanas (aluno_id, publicada_em desc);
create index semanas_ciclo_idx on public.semanas (ciclo_id);

create table public.dias (
  id                     uuid primary key default gen_random_uuid(),
  semana_id              uuid not null references public.semanas (id) on delete cascade,
  numero                 smallint not null check (numero between 1 and 14),
  descanso               boolean not null default false,
  comentario_treinador   text,
  feito_em               date,
  unique (semana_id, numero)
);

-- Catálogo para juntar variações de nome no histórico (etapa 6).
create table public.exercicios (
  id                  uuid primary key default gen_random_uuid(),
  nome                text not null,
  nome_normalizado    text not null unique,
  apelidos            text[] not null default '{}',
  levantamento_base   text check (levantamento_base in ('agachamento', 'supino', 'terra'))
);

create table public.exercicios_prescritos (
  id               uuid primary key default gen_random_uuid(),
  dia_id           uuid not null references public.dias (id) on delete cascade,
  posicao          smallint not null check (posicao >= 1),
  exercicio_id     uuid references public.exercicios (id) on delete set null,
  nome_original    text not null,
  series_qtd       smallint check (series_qtd >= 0),
  series_texto     text,
  reps_min         smallint,
  reps_max         smallint,
  reps_texto       text,
  carga_kg         numeric(6, 2),
  carga_texto      text,
  rpe_min          numeric(3, 1) check (rpe_min between 0 and 10),
  rpe_max          numeric(3, 1) check (rpe_max between 0 and 10),
  equipamento      text,
  video_url        text,
  -- Os dois campos abaixo o aluno também altera (pela função registrar_exercicio).
  intervalo_texto  text,
  nao_feito        boolean not null default false,
  unique (dia_id, posicao)
);
create index exercicios_prescritos_exercicio_idx on public.exercicios_prescritos (exercicio_id);

-- ---------------------------------------------------------------------
-- Registro do aluno (nasce no portal)
-- ---------------------------------------------------------------------

create table public.series_realizadas (
  id                       uuid primary key default gen_random_uuid(),
  exercicio_prescrito_id   uuid not null references public.exercicios_prescritos (id) on delete cascade,
  numero_serie             smallint not null check (numero_serie >= 1),
  carga_kg                 numeric(6, 2),
  carga_texto              text,
  reps                     smallint check (reps >= 0),
  feita                    boolean not null default false,
  origem                   text not null default 'portal' check (origem in ('portal', 'importacao')),
  registrado_em            timestamptz not null default now(),
  unique (exercicio_prescrito_id, numero_serie)
);

create table public.feedback_sessao (
  id            uuid primary key default gen_random_uuid(),
  dia_id        uuid not null unique references public.dias (id) on delete cascade,
  satisfacao    smallint check (satisfacao between 1 and 5),
  dificuldade   smallint check (dificuldade between 1 and 5),
  incomodo      boolean,
  ritmo_ok      boolean,
  texto         text not null default '',
  enviado_em    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Evolução, competição e referência
-- ---------------------------------------------------------------------

create table public.marcas_1rm (
  id            uuid primary key default gen_random_uuid(),
  aluno_id      uuid not null references public.alunos (id) on delete cascade,
  levantamento  text not null check (levantamento in ('agachamento', 'supino', 'terra')),
  carga_kg      numeric(6, 2) not null,
  reps          smallint not null default 1 check (reps >= 1),
  e1rm_kg       numeric(6, 2),
  data          date not null default current_date,
  origem        text not null check (origem in ('cabecalho', 'calculado', 'treino', 'competicao')),
  semana_id     uuid references public.semanas (id) on delete set null,
  criado_em     timestamptz not null default now()
);
create index marcas_1rm_aluno_idx on public.marcas_1rm (aluno_id, levantamento, data desc);

create table public.competicoes (
  id            uuid primary key default gen_random_uuid(),
  aluno_id      uuid not null references public.alunos (id) on delete cascade,
  nome_evento   text,
  data          date,
  objetivos     text,
  observacoes   text,
  comentarios   text,
  criado_em     timestamptz not null default now()
);
create index competicoes_aluno_idx on public.competicoes (aluno_id);

create table public.competicao_pedidas (
  id              uuid primary key default gen_random_uuid(),
  competicao_id   uuid not null references public.competicoes (id) on delete cascade,
  cenario         text not null check (cenario in ('ruim', 'ideal', 'excelente')),
  levantamento    text not null check (levantamento in ('agachamento', 'supino', 'terra')),
  tentativa       smallint not null check (tentativa between 1 and 3),
  percentual      numeric(5, 2) not null,
  unique (competicao_id, cenario, levantamento, tentativa)
);

create table public.competicao_resultados (
  id              uuid primary key default gen_random_uuid(),
  competicao_id   uuid not null references public.competicoes (id) on delete cascade,
  levantamento    text not null check (levantamento in ('agachamento', 'supino', 'terra')),
  tentativa       smallint not null check (tentativa between 1 and 3),
  carga_kg        numeric(6, 2),
  valida          boolean,
  unique (competicao_id, levantamento, tentativa)
);

create table public.volume_planejado (
  id             uuid primary key default gen_random_uuid(),
  ciclo_id       uuid not null references public.ciclos (id) on delete cascade,
  semana_ordem   smallint not null check (semana_ordem >= 1),
  grupo          text not null check (grupo in ('movimento', 'musculo')),
  nome           text not null,
  freq_semana    numeric(4, 1),
  series_semana  numeric(5, 1)
);
create index volume_planejado_ciclo_idx on public.volume_planejado (ciclo_id);

-- Recomendações (aba Informações Relevantes). aluno_id nulo = vale para todos os alunos do treinador.
create table public.conteudo_referencia (
  id             uuid primary key default gen_random_uuid(),
  treinador_id   uuid not null references public.perfis (id) on delete cascade default auth.uid(),
  aluno_id       uuid references public.alunos (id) on delete cascade,
  tipo           text not null check (tipo in ('recomendacoes', 'outro')),
  conteudo       text not null default '',
  atualizado_em  timestamptz not null default now()
);
create index conteudo_referencia_idx on public.conteudo_referencia (treinador_id, aluno_id);

-- ---------------------------------------------------------------------
-- atualizado_em automático
-- ---------------------------------------------------------------------
create function private.tocar_atualizado_em() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

create trigger alunos_atualizado_em before update on public.alunos
  for each row execute function private.tocar_atualizado_em();
create trigger conteudo_referencia_atualizado_em before update on public.conteudo_referencia
  for each row execute function private.tocar_atualizado_em();
