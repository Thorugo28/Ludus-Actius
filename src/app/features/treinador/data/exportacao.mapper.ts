import { Levantamento } from '@features/planilha/planilha.types';
import {
  DiaExportacao,
  PlanilhaExportacao,
  SemanaExportacao,
} from '@features/planilha/v2/exportacao.types';
import { DiaDeTreino } from '@shared/types/treino';
import { AlunoPainel, MarcaAtual, SemanaDetalhe } from './painel.types';

/** Modelos do painel → entrada do exportador v2 (função pura). */

export function paraDiaExportacao(d: DiaDeTreino): DiaExportacao {
  return {
    numero: d.numero,
    descanso: d.descanso,
    comentario: d.comentarioTreinador,
    feedback: d.feedback && {
      satisfacao: d.feedback.satisfacao,
      dificuldade: d.feedback.dificuldade,
      incomodo: d.feedback.incomodo,
      ritmoOk: d.feedback.ritmoOk,
      texto: d.feedback.texto,
    },
    exercicios: d.exercicios.map(({ prescricao: p, series }) => ({
      nome: p.nome,
      seriesQtd: p.seriesQtd,
      seriesTexto: p.seriesTexto,
      repsMin: p.repsMin,
      repsMax: p.repsMax,
      repsTexto: p.repsTexto,
      cargaKg: p.cargaKg,
      cargaTexto: p.cargaTexto,
      rpeMin: p.rpeMin,
      rpeMax: p.rpeMax,
      equipamento: p.equipamento,
      videoUrl: p.videoUrl ?? null,
      intervaloTexto: p.intervaloTexto,
      series: series.map((s) => ({
        numero: s.numero,
        cargaKg: s.cargaKg,
        cargaTexto: s.cargaTexto,
        reps: s.reps,
      })),
    })),
  };
}

export function paraSemanaExportacao(s: SemanaDetalhe): SemanaExportacao {
  return {
    numero: s.numero,
    dataInicio: s.dataInicio,
    periodo: s.periodo,
    dias: s.dias.map(paraDiaExportacao),
  };
}

export interface FontesExportacao {
  readonly treinador: string | null;
  readonly aluno: AlunoPainel;
  readonly marcas: readonly MarcaAtual[];
  readonly semanas: readonly SemanaDetalhe[];
  readonly recomendacoes: string | null;
}

export function montarPlanilhaExportacao(f: FontesExportacao): PlanilhaExportacao {
  const e1rm: Partial<Record<Levantamento, { cargaKg: number; reps: number }>> = {};
  for (const m of f.marcas) e1rm[m.levantamento] = { cargaKg: m.cargaKg, reps: m.reps };
  const comCiclo = [...f.semanas].reverse().find((s) => s.ciclo?.objetivos);
  return {
    treinador: f.treinador,
    aluno: { nome: f.aluno.nome, categoria: f.aluno.categoria },
    e1rm,
    objetivosCiclo: comCiclo?.ciclo?.objetivos ?? null,
    semanas: f.semanas.map(paraSemanaExportacao),
    recomendacoes: f.recomendacoes,
  };
}
