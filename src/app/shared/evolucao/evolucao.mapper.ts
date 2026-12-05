import { Levantamento, SerieRealizada } from '@shared/types/treino';
import { e1rmDeMarca } from '@shared/utils/e1rm';
import { normalizarNomeExercicio } from '@shared/utils/nome-exercicio';
import { GrupoExercicio, MarcaE1rm, OrigemMarca, RegistroExercicio } from './evolucao.types';

/** Linhas do Supabase (snake_case) → modelos do histórico. Funções puras. */

export interface LinhaSerieHistorico {
  numero_serie: number;
  carga_kg: number | null;
  carga_texto: string | null;
  reps: number | null;
  feita: boolean;
  origem: string;
  registrado_em: string;
}

export interface LinhaExercicioHistorico {
  id: string;
  posicao: number;
  nome_original: string;
  nao_feito: boolean;
  series_qtd: number | null;
  series_texto: string | null;
  reps_min: number | null;
  reps_max: number | null;
  reps_texto: string | null;
  carga_kg: number | null;
  carga_texto: string | null;
  rpe_min: number | null;
  rpe_max: number | null;
  exercicios: { id: string; nome: string; levantamento_base: string | null } | null;
  series_realizadas: LinhaSerieHistorico[];
}

export interface LinhaSemanaHistorico {
  id: string;
  numero: number;
  data_inicio: string | null;
  ciclos: { nome: string | null } | null;
  dias: { numero: number; exercicios_prescritos: LinhaExercicioHistorico[] }[];
}

export interface LinhaMarcaE1rm {
  id: string;
  levantamento: string;
  carga_kg: number;
  reps: number;
  e1rm_kg: number | null;
  data: string;
  origem: string;
  observacao: string | null;
  semanas: { numero: number } | null;
}

const LEVANTAMENTOS = ['agachamento', 'supino', 'terra'];

function comoLevantamento(v: string | null | undefined): Levantamento | null {
  return v && LEVANTAMENTOS.includes(v) ? (v as Levantamento) : null;
}

/** Data local 'AAAA-MM-DD' de um ISO com hora. */
export function dataLocal(isoComHora: string): string {
  const d = new Date(isoComHora);
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

/** 'AAAA-MM-DD' + n dias. */
export function somarDias(data: string, dias: number): string {
  const d = new Date(`${data}T12:00:00`);
  d.setDate(d.getDate() + dias);
  return dataLocal(d.toISOString());
}

/** Item do catálogo, ou o próprio nome (normalizado) quando ainda não está no catálogo. */
export function grupoDo(
  ex: Pick<LinhaExercicioHistorico, 'nome_original' | 'exercicios'>,
): GrupoExercicio {
  if (ex.exercicios) {
    return {
      chave: `cat:${ex.exercicios.id}`,
      nome: ex.exercicios.nome,
      levantamentoBase: comoLevantamento(ex.exercicios.levantamento_base),
    };
  }
  return {
    chave: `nome:${normalizarNomeExercicio(ex.nome_original)}`,
    nome: ex.nome_original.trim(),
    levantamentoBase: null,
  };
}

/**
 * Data do treino: o primeiro registro feito no portal; sem ele (histórico importado),
 * a data da semana + (Dia − 1); sem data na semana, nula.
 */
function dataDoTreino(
  series: readonly LinhaSerieHistorico[],
  dataSemana: string | null,
  diaNumero: number,
): string | null {
  const doPortal = series
    .filter((s) => s.origem === 'portal')
    .map((s) => s.registrado_em)
    .sort()[0];
  if (doPortal) return dataLocal(doPortal);
  return dataSemana ? somarDias(dataSemana, diaNumero - 1) : null;
}

function temRegistro(s: LinhaSerieHistorico): boolean {
  return s.carga_kg !== null || s.reps !== null || !!s.carga_texto?.trim();
}

/** Só entram exercícios com alguma série registrada (o histórico é do que foi feito). */
export function paraRegistros(semanas: readonly LinhaSemanaHistorico[]): RegistroExercicio[] {
  const saida: RegistroExercicio[] = [];
  for (const sem of semanas) {
    for (const dia of sem.dias) {
      for (const ex of dia.exercicios_prescritos) {
        const series: SerieRealizada[] = ex.series_realizadas
          .filter(temRegistro)
          .sort((a, b) => a.numero_serie - b.numero_serie)
          .map((s) => ({
            numero: s.numero_serie,
            cargaKg: s.carga_kg,
            cargaTexto: s.carga_texto,
            reps: s.reps,
            feita: s.feita,
          }));
        if (series.length === 0) continue;
        saida.push({
          exercicioId: ex.id,
          grupo: grupoDo(ex),
          nomeOriginal: ex.nome_original,
          semanaId: sem.id,
          semanaNumero: sem.numero,
          cicloNome: sem.ciclos?.nome ?? null,
          diaNumero: dia.numero,
          posicao: ex.posicao,
          data: dataDoTreino(ex.series_realizadas, sem.data_inicio, dia.numero),
          prescricao: {
            seriesQtd: ex.series_qtd,
            seriesTexto: ex.series_texto,
            repsMin: ex.reps_min,
            repsMax: ex.reps_max,
            repsTexto: ex.reps_texto,
            cargaKg: ex.carga_kg,
            cargaTexto: ex.carga_texto,
            rpeMin: ex.rpe_min,
            rpeMax: ex.rpe_max,
          },
          series,
          naoFeito: ex.nao_feito,
        });
      }
    }
  }
  return saida;
}

export function paraMarca(l: LinhaMarcaE1rm): MarcaE1rm | null {
  const levantamento = comoLevantamento(l.levantamento);
  if (!levantamento) return null;
  return {
    id: l.id,
    levantamento,
    e1rmKg: e1rmDeMarca(Number(l.carga_kg), l.reps, l.e1rm_kg === null ? null : Number(l.e1rm_kg)),
    cargaKg: Number(l.carga_kg),
    reps: l.reps,
    data: l.data,
    origem: l.origem as OrigemMarca,
    observacao: l.observacao,
    semanaNumero: l.semanas?.numero ?? null,
  };
}
