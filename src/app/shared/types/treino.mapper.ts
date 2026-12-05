import { DiaDeTreino, ExercicioDoDia, FeedbackSessao, SerieRealizada } from '@shared/types/treino';

/**
 * Converte as linhas do Supabase (snake_case) nos modelos do front.
 * Funções puras; o formato das linhas é o do `select` em features/aluno/data/treino.repository.ts
 * (o painel do treinador usa o mesmo formato).
 */

export interface LinhaSerie {
  numero_serie: number;
  carga_kg: number | null;
  carga_texto: string | null;
  reps: number | null;
  feita: boolean;
}

export interface LinhaExercicio {
  id: string;
  posicao: number;
  nome_original: string;
  series_qtd: number | null;
  series_texto: string | null;
  reps_min: number | null;
  reps_max: number | null;
  reps_texto: string | null;
  carga_kg: number | null;
  carga_texto: string | null;
  rpe_min: number | null;
  rpe_max: number | null;
  equipamento: string | null;
  intervalo_texto: string | null;
  video_url?: string | null;
  nao_feito: boolean;
  series_realizadas: LinhaSerie[];
}

export interface LinhaFeedback {
  satisfacao: number | null;
  dificuldade: number | null;
  incomodo: boolean | null;
  ritmo_ok: boolean | null;
  texto: string;
  enviado_em: string;
}

export interface LinhaDia {
  id: string;
  semana_id: string;
  numero: number;
  descanso: boolean;
  comentario_treinador: string | null;
  exercicios_prescritos: LinhaExercicio[];
  /** dia_id é único em feedback_sessao: o PostgREST devolve objeto ou nulo. */
  feedback_sessao: LinhaFeedback | LinhaFeedback[] | null;
}

export function paraSerie(l: LinhaSerie): SerieRealizada {
  return {
    numero: l.numero_serie,
    cargaKg: l.carga_kg,
    cargaTexto: l.carga_texto,
    reps: l.reps,
    feita: l.feita,
  };
}

export function paraFeedback(l: LinhaFeedback): FeedbackSessao {
  return {
    satisfacao: l.satisfacao,
    dificuldade: l.dificuldade,
    incomodo: l.incomodo,
    ritmoOk: l.ritmo_ok,
    texto: l.texto ?? '',
    enviadoEm: l.enviado_em,
  };
}

export function paraExercicio(l: LinhaExercicio): ExercicioDoDia {
  return {
    prescricao: {
      id: l.id,
      posicao: l.posicao,
      nome: l.nome_original.trim(),
      seriesQtd: l.series_qtd,
      seriesTexto: l.series_texto,
      repsMin: l.reps_min,
      repsMax: l.reps_max,
      repsTexto: l.reps_texto,
      cargaKg: l.carga_kg,
      cargaTexto: l.carga_texto,
      rpeMin: l.rpe_min,
      rpeMax: l.rpe_max,
      equipamento: l.equipamento,
      intervaloTexto: l.intervalo_texto,
      ...(l.video_url === undefined ? {} : { videoUrl: l.video_url }),
    },
    series: [...(l.series_realizadas ?? [])]
      .sort((a, b) => a.numero_serie - b.numero_serie)
      .map(paraSerie),
    naoFeito: l.nao_feito,
  };
}

export function paraDia(l: LinhaDia): DiaDeTreino {
  const feedback = Array.isArray(l.feedback_sessao) ? l.feedback_sessao[0] : l.feedback_sessao;
  return {
    id: l.id,
    semanaId: l.semana_id,
    numero: l.numero,
    descanso: l.descanso,
    comentarioTreinador: l.comentario_treinador,
    exercicios: [...(l.exercicios_prescritos ?? [])]
      .sort((a, b) => a.posicao - b.posicao)
      .map(paraExercicio),
    feedback: feedback ? paraFeedback(feedback) : null,
  };
}
