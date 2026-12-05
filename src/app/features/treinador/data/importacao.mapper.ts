import { Json } from '@core/supabase/database.types';
import { PlanilhaBruta, PlanilhaLida, SemanaLida } from '@features/planilha/planilha.types';
import {
  ConflitoImportacao,
  DivergenciaImportacao,
  EscolhasImportacao,
  RelatorioImportacao,
  RelatorioSemana,
} from './importacao.types';

/** Semanas que o treinador marcou para importar. */
export function semanasEscolhidas(lida: PlanilhaLida, escolhas: EscolhasImportacao): SemanaLida[] {
  return lida.semanas.filter((s) => escolhas.semanas[s.numero]?.importar);
}

/**
 * Monta o jsonb de `aplicar_importacao` a partir do que o importador leu e das escolhas da prévia.
 * Objetivos do ciclo e categoria vêm da última semana escolhida que os tiver.
 */
export function montarDados(lida: PlanilhaLida, escolhas: EscolhasImportacao): Json {
  const semanas = semanasEscolhidas(lida, escolhas);
  const ultimoCom = <T>(ler: (s: SemanaLida) => T | null): T | null =>
    [...semanas]
      .reverse()
      .map(ler)
      .find((v) => v !== null) ?? null;

  return {
    ciclo: { id: escolhas.cicloId, objetivos: ultimoCom((s) => s.cabecalho.objetivosCiclo) },
    categoria: ultimoCom((s) => s.cabecalho.categoria),
    recomendacoes: escolhas.atualizarRecomendacoes ? lida.recomendacoes : null,
    semanas: semanas.map((s) => ({
      numero: s.numero,
      aba: s.aba,
      data_inicio: s.cabecalho.data,
      periodo: s.cabecalho.periodo,
      publicar: escolhas.semanas[s.numero]?.publicar ?? false,
      e1rm: Object.entries(s.cabecalho.e1rm).map(([levantamento, m]) => ({
        levantamento,
        carga_kg: m.cargaKg,
        reps: m.reps,
      })),
      dias: s.dias.map((d) => ({
        numero: d.numero,
        descanso: d.descanso,
        comentario: d.comentarioTreinador,
        feedback: d.feedback && {
          satisfacao: d.feedback.satisfacao,
          dificuldade: d.feedback.dificuldade,
          incomodo: d.feedback.incomodo,
          ritmo_ok: d.feedback.ritmoOk,
          texto: d.feedback.texto,
        },
        exercicios: d.exercicios.map((e) => ({
          posicao: e.posicao,
          nome: e.nome,
          series_qtd: e.seriesQtd,
          series_texto: e.seriesTexto,
          reps_min: e.repsMin,
          reps_max: e.repsMax,
          reps_texto: e.repsTexto,
          carga_kg: e.cargaKg,
          carga_texto: e.cargaTexto,
          rpe_min: e.rpeMin,
          rpe_max: e.rpeMax,
          equipamento: e.equipamento,
          video_url: e.videoUrl,
          intervalo_texto: e.intervaloTexto,
          series: e.series.map((r) => ({
            numero: r.numero,
            carga_kg: r.cargaKg,
            carga_texto: r.cargaTexto,
            reps: r.reps,
          })),
        })),
      })),
    })),
  } as unknown as Json;
}

/** O bruto vai inteiro para auditoria (`importacoes.bruto`). */
export function montarBruto(bruta: PlanilhaBruta): Json {
  return bruta as unknown as Json;
}

type Obj = Record<string, unknown>;

const num = (o: Obj, k: string): number => Number(o[k] ?? 0);
const str = (o: Obj, k: string): string => String(o[k] ?? '');
const lista = (o: Obj, k: string): Obj[] => (Array.isArray(o[k]) ? (o[k] as Obj[]) : []);

/** jsonb da RPC → RelatorioImportacao. */
export function paraRelatorio(json: unknown): RelatorioImportacao {
  const r = (json ?? {}) as Obj;
  return {
    simulacao: r['simulacao'] === true,
    cicloCriado: r['ciclo_criado'] === true,
    semanas: lista(r, 'semanas').map((s): RelatorioSemana => ({
      numero: num(s, 'numero'),
      aba: str(s, 'aba'),
      semanaId: str(s, 'semana_id'),
      acao: s['acao'] === 'criada' ? 'criada' : 'atualizada',
      publicada: s['publicada'] === true,
      publicadaAgora: s['publicada_agora'] === true,
      exerciciosCriados: num(s, 'exercicios_criados'),
      exerciciosAlterados: num(s, 'exercicios_alterados'),
      exerciciosIguais: num(s, 'exercicios_iguais'),
      exerciciosRemovidos: num(s, 'exercicios_removidos'),
      seriesImportadas: num(s, 'series_importadas'),
      seriesAtualizadas: num(s, 'series_atualizadas'),
      seriesMantidasPortal: num(s, 'series_mantidas_portal'),
      feedbacksImportados: num(s, 'feedbacks_importados'),
      feedbacksMantidosPortal: num(s, 'feedbacks_mantidos_portal'),
    })),
    conflitos: lista(r, 'conflitos').map((c): ConflitoImportacao => ({
      semana: num(c, 'semana'),
      dia: num(c, 'dia'),
      posicao: num(c, 'posicao'),
      tipo: c['tipo'] === 'sumiu' ? 'sumiu' : 'trocou_exercicio',
      nomePortal: str(c, 'nome_portal'),
      nomePlanilha: c['nome_planilha'] == null ? null : str(c, 'nome_planilha'),
      seriesRegistradas: num(c, 'series_registradas'),
    })),
    divergencias: lista(r, 'divergencias').map((d): DivergenciaImportacao => ({
      semana: num(d, 'semana'),
      dia: num(d, 'dia'),
      posicao: num(d, 'posicao'),
      exercicio: str(d, 'exercicio'),
      serie: num(d, 'serie'),
      portal: str(d, 'portal'),
      planilha: str(d, 'planilha'),
    })),
    avisos: Array.isArray(r['avisos']) ? (r['avisos'] as unknown[]).map(String) : [],
    recomendacoesAtualizadas: r['recomendacoes_atualizadas'] === true,
    precisaConfirmar: r['precisa_confirmar'] === true,
  };
}
