-- =====================================================================
-- Ludus Actius · etapa 4: importação da planilha v2
--
-- public.aplicar_importacao grava, numa transação, o que o importador do
-- front leu da planilha (features/planilha/v2). Com p_simular = true faz
-- exatamente o mesmo trabalho e desfaz tudo no fim: é assim que a prévia
-- mostra criado / alterado / ignorado / conflito sem gravar nada.
--
-- Regras de reimportação (especificação, "Supabase manda"):
--  - A chave de uma linha é (ciclo, semana, dia, posição). Reimportar a mesma
--    semana atualiza a prescrição dessas linhas.
--  - Séries realizadas e feedback do portal nunca são apagados nem
--    sobrescritos. Se a planilha traz séries e o portal não tem nada para a
--    linha, elas entram com origem = 'importacao'. Valores diferentes: vale o
--    portal e a diferença vai para o relatório.
--  - Linha com registro do aluno que sumiu ou mudou de exercício na planilha
--    é conflito: a prévia pede confirmação. Confirmado, a linha antiga é
--    mantida (com os registros) no fim do dia; nada é apagado.
--  - Comentário do dia e intervalo só são trocados quando a planilha traz valor.
--  - Aluno desativado: a semana é gravada, mas não é publicada.
-- =====================================================================

-- Nome para comparar exercícios ("Supino Comp TNG " = "supino comp tng").
create function private.nome_normalizado(p text)
returns text
language sql immutable set search_path = '' as $$
  select lower(regexp_replace(btrim(coalesce(p, '')), '\s+', ' ', 'g'))
$$;

-- Texto curto de uma série para o relatório: "140 × 7", "PC × 8".
create function private.texto_serie(p_kg numeric, p_texto text, p_reps smallint)
returns text
language sql immutable set search_path = '' as $$
  select concat_ws(' × ',
           coalesce(p_texto, trim(trailing '.' from trim(trailing '0' from p_kg::text)), '—'),
           coalesce(p_reps::text, '—'))
$$;

create function private.importar_planilha(
  p_aluno_id uuid,
  p_arquivo_nome text,
  p_dados jsonb,
  p_bruto jsonb
)
returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_ativo        boolean;
  v_ciclo_id     uuid := nullif(p_dados #>> '{ciclo,id}', '')::uuid;
  v_ciclo_criado boolean := false;
  v_importacao   uuid;
  v_semana_j     jsonb;
  v_dia_j        jsonb;
  v_ex_j         jsonb;
  v_serie_j      jsonb;
  v_semana       public.semanas%rowtype;
  v_semana_nova  boolean;
  v_publicar     boolean;
  v_dia_id       uuid;
  v_ex_id        uuid;
  v_ex_antigo    public.exercicios_prescritos%rowtype;
  v_serie_antiga public.series_realizadas%rowtype;
  v_fb_antigo    public.feedback_sessao%rowtype;
  v_n_planilha   int;
  v_registros    int;
  v_novo         public.exercicios_prescritos%rowtype;
  v_cont         jsonb;
  v_semanas_rel  jsonb := '[]';
  v_conflitos    jsonb := '[]';
  v_divergencias jsonb := '[]';
  v_avisos       jsonb := '[]';
  v_rec          record;
  v_mov          int;
  v_kg           numeric;
  v_txt          text;
  v_reps         smallint;
begin
  select a.ativo into v_ativo from public.alunos a where a.id = p_aluno_id;
  if not found then
    raise exception 'Aluno não encontrado.' using errcode = 'P0002';
  end if;

  -- Ciclo: o escolhido na prévia ou um novo.
  if v_ciclo_id is not null then
    if not exists (select 1 from public.ciclos c where c.id = v_ciclo_id and c.aluno_id = p_aluno_id) then
      raise exception 'Ciclo não pertence a este aluno.' using errcode = '22023';
    end if;
  else
    insert into public.ciclos (aluno_id, objetivos, total_semanas, data_inicio)
    values (
      p_aluno_id,
      nullif(btrim(p_dados #>> '{ciclo,objetivos}'), ''),
      nullif(jsonb_array_length(coalesce(p_dados -> 'semanas', '[]')), 0),
      (select min((s ->> 'data_inicio')::date) from jsonb_array_elements(coalesce(p_dados -> 'semanas', '[]')) s)
    )
    returning id into v_ciclo_id;
    v_ciclo_criado := true;
  end if;

  if not v_ciclo_criado and nullif(btrim(p_dados #>> '{ciclo,objetivos}'), '') is not null then
    update public.ciclos set objetivos = btrim(p_dados #>> '{ciclo,objetivos}')
     where id = v_ciclo_id and objetivos is distinct from btrim(p_dados #>> '{ciclo,objetivos}');
  end if;

  if nullif(btrim(p_dados ->> 'categoria'), '') is not null then
    update public.alunos set categoria = btrim(p_dados ->> 'categoria')
     where id = p_aluno_id and categoria is distinct from btrim(p_dados ->> 'categoria');
  end if;

  insert into public.importacoes (aluno_id, arquivo_nome, status, bruto)
  values (p_aluno_id, coalesce(nullif(btrim(p_arquivo_nome), ''), 'planilha.xlsx'), 'aplicada', p_bruto)
  returning id into v_importacao;

  -- -------------------------------------------------------------------
  -- Semanas
  -- -------------------------------------------------------------------
  for v_semana_j in select * from jsonb_array_elements(coalesce(p_dados -> 'semanas', '[]'))
  loop
    v_cont := jsonb_build_object(
      'exercicios_criados', 0, 'exercicios_alterados', 0, 'exercicios_iguais', 0,
      'exercicios_removidos', 0, 'series_importadas', 0, 'series_atualizadas', 0,
      'series_mantidas_portal', 0, 'feedbacks_importados', 0, 'feedbacks_mantidos_portal', 0);

    select * into v_semana from public.semanas s
     where s.aluno_id = p_aluno_id and s.ciclo_id = v_ciclo_id
       and s.numero = (v_semana_j ->> 'numero')::smallint
     order by s.criado_em
     limit 1;
    v_semana_nova := not found;

    if v_semana_nova then
      insert into public.semanas (aluno_id, ciclo_id, numero, rotulo_aba, data_inicio, periodo, importacao_id)
      values (p_aluno_id, v_ciclo_id, (v_semana_j ->> 'numero')::smallint, v_semana_j ->> 'aba',
              (v_semana_j ->> 'data_inicio')::date, nullif(btrim(v_semana_j ->> 'periodo'), ''), v_importacao)
      returning * into v_semana;
    else
      update public.semanas
         set rotulo_aba    = v_semana_j ->> 'aba',
             data_inicio   = coalesce((v_semana_j ->> 'data_inicio')::date, data_inicio),
             periodo       = coalesce(nullif(btrim(v_semana_j ->> 'periodo'), ''), periodo),
             importacao_id = v_importacao
       where id = v_semana.id
      returning * into v_semana;
    end if;

    v_publicar := coalesce((v_semana_j ->> 'publicar')::boolean, false) and v_semana.publicada_em is null;
    if v_publicar and not v_ativo then
      v_publicar := false;
      v_avisos := v_avisos || to_jsonb(format(
        'Semana %s gravada sem publicar: o aluno está desativado.', v_semana.numero));
    end if;

    -- E1RM do cabeçalho: substitui o desta semana.
    delete from public.marcas_1rm m where m.semana_id = v_semana.id and m.origem = 'cabecalho';
    insert into public.marcas_1rm (aluno_id, levantamento, carga_kg, reps, e1rm_kg, data, origem, semana_id)
    select p_aluno_id, e ->> 'levantamento', (e ->> 'carga_kg')::numeric, (e ->> 'reps')::smallint,
           case when (e ->> 'reps')::int = 1 then (e ->> 'carga_kg')::numeric end,
           coalesce(v_semana.data_inicio, current_date), 'cabecalho', v_semana.id
      from jsonb_array_elements(coalesce(v_semana_j -> 'e1rm', '[]')) e;

    -- -----------------------------------------------------------------
    -- Dias
    -- -----------------------------------------------------------------
    for v_dia_j in select * from jsonb_array_elements(coalesce(v_semana_j -> 'dias', '[]'))
    loop
      insert into public.dias (semana_id, numero, descanso, comentario_treinador)
      values (v_semana.id, (v_dia_j ->> 'numero')::smallint, coalesce((v_dia_j ->> 'descanso')::boolean, false),
              nullif(btrim(v_dia_j ->> 'comentario'), ''))
      on conflict (semana_id, numero) do update
         set descanso = excluded.descanso,
             comentario_treinador = coalesce(excluded.comentario_treinador, public.dias.comentario_treinador)
      returning id into v_dia_id;

      v_n_planilha := jsonb_array_length(coalesce(v_dia_j -> 'exercicios', '[]'));

      -- Linhas do portal que conflitam (trocou de exercício ou sumiu) e têm registro:
      -- saem do caminho (posição + 1000) e voltam no fim do dia.
      for v_rec in
        select e.id, e.posicao, e.nome_original,
               (select count(*) from public.series_realizadas r where r.exercicio_prescrito_id = e.id) as qtd_series,
               e.nao_feito,
               (v_dia_j -> 'exercicios' -> (e.posicao - 1)) as planilha
          from public.exercicios_prescritos e
         where e.dia_id = v_dia_id
         order by e.posicao
      loop
        v_registros := v_rec.qtd_series + case when v_rec.nao_feito then 1 else 0 end;
        if v_rec.planilha is not null
           and private.nome_normalizado(v_rec.planilha ->> 'nome') = private.nome_normalizado(v_rec.nome_original) then
          continue;
        end if;
        if v_registros = 0 then
          if v_rec.planilha is null then
            delete from public.exercicios_prescritos where id = v_rec.id;
            v_cont := jsonb_set(v_cont, '{exercicios_removidos}', to_jsonb((v_cont ->> 'exercicios_removidos')::int + 1));
          end if;
          continue; -- sem registro: a linha é só atualizada com o exercício novo
        end if;
        v_conflitos := v_conflitos || jsonb_build_object(
          'semana', v_semana.numero, 'dia', (v_dia_j ->> 'numero')::int, 'posicao', v_rec.posicao,
          'tipo', case when v_rec.planilha is null then 'sumiu' else 'trocou_exercicio' end,
          'nome_portal', v_rec.nome_original, 'nome_planilha', v_rec.planilha ->> 'nome',
          'series_registradas', v_rec.qtd_series);
        update public.exercicios_prescritos set posicao = posicao + 1000 where id = v_rec.id;
      end loop;

      -- Linhas da planilha
      for v_ex_j in select * from jsonb_array_elements(coalesce(v_dia_j -> 'exercicios', '[]'))
      loop
        v_novo.nome_original   := btrim(v_ex_j ->> 'nome');
        v_novo.series_qtd      := (v_ex_j ->> 'series_qtd')::smallint;
        v_novo.series_texto    := v_ex_j ->> 'series_texto';
        v_novo.reps_min        := (v_ex_j ->> 'reps_min')::smallint;
        v_novo.reps_max        := (v_ex_j ->> 'reps_max')::smallint;
        v_novo.reps_texto      := v_ex_j ->> 'reps_texto';
        v_novo.carga_kg        := (v_ex_j ->> 'carga_kg')::numeric;
        v_novo.carga_texto     := v_ex_j ->> 'carga_texto';
        v_novo.rpe_min         := (v_ex_j ->> 'rpe_min')::numeric;
        v_novo.rpe_max         := (v_ex_j ->> 'rpe_max')::numeric;
        v_novo.equipamento     := v_ex_j ->> 'equipamento';
        v_novo.video_url       := v_ex_j ->> 'video_url';
        v_novo.intervalo_texto := nullif(btrim(v_ex_j ->> 'intervalo_texto'), '');

        select * into v_ex_antigo from public.exercicios_prescritos e
         where e.dia_id = v_dia_id and e.posicao = (v_ex_j ->> 'posicao')::smallint;

        if not found then
          insert into public.exercicios_prescritos (
            dia_id, posicao, exercicio_id, nome_original, series_qtd, series_texto, reps_min, reps_max,
            reps_texto, carga_kg, carga_texto, rpe_min, rpe_max, equipamento, video_url, intervalo_texto)
          values (
            v_dia_id, (v_ex_j ->> 'posicao')::smallint,
            (select x.id from public.exercicios x where x.nome_normalizado = private.nome_normalizado(v_novo.nome_original)),
            v_novo.nome_original, v_novo.series_qtd, v_novo.series_texto, v_novo.reps_min, v_novo.reps_max,
            v_novo.reps_texto, v_novo.carga_kg, v_novo.carga_texto, v_novo.rpe_min, v_novo.rpe_max,
            v_novo.equipamento, v_novo.video_url, v_novo.intervalo_texto)
          returning id into v_ex_id;
          v_cont := jsonb_set(v_cont, '{exercicios_criados}', to_jsonb((v_cont ->> 'exercicios_criados')::int + 1));
        else
          v_ex_id := v_ex_antigo.id;
          if (v_ex_antigo.nome_original, v_ex_antigo.series_qtd, v_ex_antigo.series_texto, v_ex_antigo.reps_min,
              v_ex_antigo.reps_max, v_ex_antigo.reps_texto, v_ex_antigo.carga_kg, v_ex_antigo.carga_texto,
              v_ex_antigo.rpe_min, v_ex_antigo.rpe_max, v_ex_antigo.equipamento, v_ex_antigo.video_url)
             is distinct from
             (v_novo.nome_original, v_novo.series_qtd, v_novo.series_texto, v_novo.reps_min,
              v_novo.reps_max, v_novo.reps_texto, v_novo.carga_kg, v_novo.carga_texto,
              v_novo.rpe_min, v_novo.rpe_max, v_novo.equipamento, v_novo.video_url)
             or (v_novo.intervalo_texto is not null and v_novo.intervalo_texto is distinct from v_ex_antigo.intervalo_texto)
          then
            update public.exercicios_prescritos
               set nome_original = v_novo.nome_original, series_qtd = v_novo.series_qtd,
                   series_texto = v_novo.series_texto, reps_min = v_novo.reps_min, reps_max = v_novo.reps_max,
                   reps_texto = v_novo.reps_texto, carga_kg = v_novo.carga_kg, carga_texto = v_novo.carga_texto,
                   rpe_min = v_novo.rpe_min, rpe_max = v_novo.rpe_max, equipamento = v_novo.equipamento,
                   video_url = v_novo.video_url,
                   intervalo_texto = coalesce(v_novo.intervalo_texto, intervalo_texto),
                   exercicio_id = case
                     when private.nome_normalizado(nome_original) = private.nome_normalizado(v_novo.nome_original)
                       then exercicio_id
                     else (select x.id from public.exercicios x
                            where x.nome_normalizado = private.nome_normalizado(v_novo.nome_original)) end
             where id = v_ex_id;
            v_cont := jsonb_set(v_cont, '{exercicios_alterados}', to_jsonb((v_cont ->> 'exercicios_alterados')::int + 1));
          else
            v_cont := jsonb_set(v_cont, '{exercicios_iguais}', to_jsonb((v_cont ->> 'exercicios_iguais')::int + 1));
          end if;
        end if;

        -- Séries que vieram na planilha (histórico)
        for v_serie_j in select * from jsonb_array_elements(coalesce(v_ex_j -> 'series', '[]'))
        loop
          v_kg   := (v_serie_j ->> 'carga_kg')::numeric;
          v_txt  := v_serie_j ->> 'carga_texto';
          v_reps := (v_serie_j ->> 'reps')::smallint;
          select * into v_serie_antiga from public.series_realizadas r
           where r.exercicio_prescrito_id = v_ex_id and r.numero_serie = (v_serie_j ->> 'numero')::smallint;
          if not found then
            insert into public.series_realizadas (exercicio_prescrito_id, numero_serie, carga_kg, carga_texto, reps, feita, origem)
            values (v_ex_id, (v_serie_j ->> 'numero')::smallint, v_kg, v_txt, v_reps, true, 'importacao');
            v_cont := jsonb_set(v_cont, '{series_importadas}', to_jsonb((v_cont ->> 'series_importadas')::int + 1));
          elsif (v_serie_antiga.carga_kg, v_serie_antiga.carga_texto, v_serie_antiga.reps)
                is not distinct from (v_kg, v_txt, v_reps) then
            null; -- igual
          elsif v_serie_antiga.origem = 'importacao' then
            update public.series_realizadas
               set carga_kg = v_kg, carga_texto = v_txt, reps = v_reps
             where id = v_serie_antiga.id;
            v_cont := jsonb_set(v_cont, '{series_atualizadas}', to_jsonb((v_cont ->> 'series_atualizadas')::int + 1));
          else
            v_cont := jsonb_set(v_cont, '{series_mantidas_portal}', to_jsonb((v_cont ->> 'series_mantidas_portal')::int + 1));
            v_divergencias := v_divergencias || jsonb_build_object(
              'semana', v_semana.numero, 'dia', (v_dia_j ->> 'numero')::int,
              'posicao', (v_ex_j ->> 'posicao')::int, 'exercicio', v_novo.nome_original,
              'serie', (v_serie_j ->> 'numero')::int,
              'portal', private.texto_serie(v_serie_antiga.carga_kg, v_serie_antiga.carga_texto, v_serie_antiga.reps),
              'planilha', private.texto_serie(v_kg, v_txt, v_reps));
          end if;
        end loop;
      end loop;

      -- Linhas antigas com registro voltam para o fim do dia, na ordem em que estavam.
      v_mov := 0;
      for v_rec in
        select e.id from public.exercicios_prescritos e
         where e.dia_id = v_dia_id and e.posicao > 1000 order by e.posicao
      loop
        v_mov := v_mov + 1;
        update public.exercicios_prescritos set posicao = v_n_planilha + v_mov where id = v_rec.id;
      end loop;

      -- Feedback que veio na planilha: só entra se o portal ainda não tem.
      if v_dia_j -> 'feedback' is not null and jsonb_typeof(v_dia_j -> 'feedback') = 'object' then
        select * into v_fb_antigo from public.feedback_sessao f where f.dia_id = v_dia_id;
        if not found then
          insert into public.feedback_sessao (dia_id, satisfacao, dificuldade, incomodo, ritmo_ok, texto)
          values (v_dia_id, (v_dia_j #>> '{feedback,satisfacao}')::smallint,
                  (v_dia_j #>> '{feedback,dificuldade}')::smallint,
                  (v_dia_j #>> '{feedback,incomodo}')::boolean,
                  (v_dia_j #>> '{feedback,ritmo_ok}')::boolean,
                  coalesce(v_dia_j #>> '{feedback,texto}', ''));
          v_cont := jsonb_set(v_cont, '{feedbacks_importados}', to_jsonb((v_cont ->> 'feedbacks_importados')::int + 1));
        elsif (v_fb_antigo.satisfacao, v_fb_antigo.dificuldade, v_fb_antigo.incomodo, v_fb_antigo.ritmo_ok, v_fb_antigo.texto)
              is distinct from
              ((v_dia_j #>> '{feedback,satisfacao}')::smallint, (v_dia_j #>> '{feedback,dificuldade}')::smallint,
               (v_dia_j #>> '{feedback,incomodo}')::boolean, (v_dia_j #>> '{feedback,ritmo_ok}')::boolean,
               coalesce(v_dia_j #>> '{feedback,texto}', '')) then
          v_cont := jsonb_set(v_cont, '{feedbacks_mantidos_portal}', to_jsonb((v_cont ->> 'feedbacks_mantidos_portal')::int + 1));
        end if;
      end if;
    end loop;

    if v_publicar then
      update public.semanas set publicada_em = now() where id = v_semana.id returning * into v_semana;
    end if;

    v_semanas_rel := v_semanas_rel || (jsonb_build_object(
      'numero', v_semana.numero, 'aba', v_semana.rotulo_aba, 'semana_id', v_semana.id,
      'acao', case when v_semana_nova then 'criada' else 'atualizada' end,
      'publicada', v_semana.publicada_em is not null,
      'publicada_agora', v_publicar) || v_cont);
  end loop;

  -- Recomendações gerais (aba Informações Relevantes), se o treinador marcou.
  if nullif(btrim(p_dados ->> 'recomendacoes'), '') is not null then
    update public.conteudo_referencia
       set conteudo = p_dados ->> 'recomendacoes'
     where treinador_id = (select auth.uid()) and aluno_id is null and tipo = 'recomendacoes';
    if not found then
      insert into public.conteudo_referencia (treinador_id, aluno_id, tipo, conteudo)
      values ((select auth.uid()), null, 'recomendacoes', p_dados ->> 'recomendacoes');
    end if;
  end if;

  return jsonb_build_object(
    'importacao_id', v_importacao,
    'ciclo_id', v_ciclo_id,
    'ciclo_criado', v_ciclo_criado,
    'semanas', v_semanas_rel,
    'conflitos', v_conflitos,
    'divergencias', v_divergencias,
    'avisos', v_avisos,
    'recomendacoes_atualizadas', nullif(btrim(p_dados ->> 'recomendacoes'), '') is not null,
    'precisa_confirmar', jsonb_array_length(v_conflitos) > 0);
end $$;

-- ---------------------------------------------------------------------
-- API
-- ---------------------------------------------------------------------
create function public.aplicar_importacao(
  p_aluno_id uuid,
  p_arquivo_nome text,
  p_dados jsonb,
  p_bruto jsonb default null,
  p_simular boolean default true,
  p_confirmar_conflitos boolean default false
)
returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_relatorio jsonb;
begin
  -- Roda com as permissões de quem chama (RLS vale), mas confere antes para dar erro claro.
  if private.acesso_aluno(p_aluno_id) is distinct from 'treinador' then
    raise exception 'Só o treinador do aluno pode importar a planilha.' using errcode = '42501';
  end if;
  if jsonb_typeof(p_dados -> 'semanas') is distinct from 'array' then
    raise exception 'Dados da importação sem a lista de semanas.' using errcode = '22023';
  end if;

  if p_simular then
    -- Faz tudo e desfaz: a prévia é o relatório real, sem gravar nada.
    begin
      v_relatorio := private.importar_planilha(p_aluno_id, p_arquivo_nome, p_dados, p_bruto);
      raise exception 'simulação' using errcode = 'LDSIM';
    exception when sqlstate 'LDSIM' then
      null;
    end;
    -- Ids gerados na simulação foram desfeitos: não vão para o front.
    return v_relatorio - 'importacao_id' - 'ciclo_id' || jsonb_build_object('simulacao', true);
  end if;

  v_relatorio := private.importar_planilha(p_aluno_id, p_arquivo_nome, p_dados, p_bruto);
  if (v_relatorio ->> 'precisa_confirmar')::boolean and not p_confirmar_conflitos then
    raise exception 'A planilha mexe em exercícios que o aluno já registrou. Confira a prévia e confirme.'
      using errcode = 'P0001', hint = 'CONFLITO_IMPORTACAO';
  end if;

  update public.importacoes set relatorio = v_relatorio where id = (v_relatorio ->> 'importacao_id')::uuid;
  return v_relatorio || jsonb_build_object('simulacao', false);
end $$;
comment on function public.aplicar_importacao is
  'Grava a planilha importada (p_simular = false) ou devolve a prévia do que mudaria (p_simular = true).';

revoke execute on function private.nome_normalizado(text) from public, anon;
revoke execute on function private.texto_serie(numeric, text, smallint) from public, anon;
revoke execute on function private.importar_planilha(uuid, text, jsonb, jsonb) from public, anon;
grant execute on function private.nome_normalizado(text) to authenticated;
grant execute on function private.texto_serie(numeric, text, smallint) to authenticated;
grant execute on function private.importar_planilha(uuid, text, jsonb, jsonb) to authenticated;

revoke execute on function public.aplicar_importacao(uuid, text, jsonb, jsonb, boolean, boolean) from public, anon;
grant execute on function public.aplicar_importacao(uuid, text, jsonb, jsonb, boolean, boolean) to authenticated;
