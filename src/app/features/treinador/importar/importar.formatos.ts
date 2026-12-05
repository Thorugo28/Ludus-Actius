import { ExercicioLido, SerieLida } from '@features/planilha/planilha.types';
import { CicloResumo, RelatorioSemana } from '../data/importacao.types';

/** Textos curtos da prévia. Funções puras (testadas em importar.formatos.spec.ts). */

const kg = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });

function faixa(min: number | null, max: number | null, separador = ' a '): string | null {
  if (min === null) return null;
  return max === null || max === min ? kg(min) : `${kg(min)}${separador}${kg(max)}`;
}

/** "3 × 8", "4x8", "3 idas e 2 voltas", "3 × 6 a 10". */
export function textoSeriesReps(e: ExercicioLido): string {
  const reps = e.repsTexto ?? faixa(e.repsMin, e.repsMax);
  if (e.seriesTexto) {
    // "4x8" já traz as repetições; "3 idas e 2 voltas" não.
    if (e.seriesQtd !== null || !reps) return e.seriesTexto;
    return `${e.seriesTexto} × ${reps}`;
  }
  if (e.seriesQtd !== null && reps) return `${e.seriesQtd} × ${reps}`;
  return e.seriesQtd?.toString() ?? reps ?? '—';
}

export function textoCarga(e: { cargaKg: number | null; cargaTexto: string | null }): string {
  if (e.cargaTexto) return e.cargaTexto;
  return e.cargaKg === null ? '—' : `${kg(e.cargaKg)} kg`;
}

export function textoRpe(e: ExercicioLido): string {
  return faixa(e.rpeMin, e.rpeMax, '-') ?? '—';
}

/** "140×7, 140×7" */
export function textoSeriesFeitas(series: readonly SerieLida[]): string {
  if (series.length === 0) return '—';
  return series
    .map((s) => `${s.cargaTexto ?? (s.cargaKg === null ? '?' : kg(s.cargaKg))}×${s.reps ?? '?'}`)
    .join(', ');
}

export function rotuloCiclo(c: CicloResumo): string {
  const nome =
    c.nome ??
    (c.dataInicio
      ? `Ciclo de ${new Date(`${c.dataInicio}T12:00:00`).toLocaleDateString('pt-BR')}`
      : `Ciclo criado em ${new Date(c.criadoEm).toLocaleDateString('pt-BR')}`);
  return `${nome} · ${c.qtdSemanas} ${c.qtdSemanas === 1 ? 'semana' : 'semanas'}`;
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** Resumo do que a importação faz numa semana: "Nova: 42 exercícios, 80 séries do histórico". */
export function resumoSemana(r: RelatorioSemana): string {
  const partes: string[] = [];
  if (r.exerciciosCriados)
    partes.push(plural(r.exerciciosCriados, 'exercício novo', 'exercícios novos'));
  if (r.exerciciosAlterados) partes.push(plural(r.exerciciosAlterados, 'alterado', 'alterados'));
  if (r.exerciciosRemovidos) partes.push(plural(r.exerciciosRemovidos, 'removido', 'removidos'));
  if (r.exerciciosIguais && r.acao === 'atualizada')
    partes.push(plural(r.exerciciosIguais, 'sem mudança', 'sem mudança'));
  const series = r.seriesImportadas + r.seriesAtualizadas;
  if (series) partes.push(plural(series, 'série do histórico', 'séries do histórico'));
  if (r.feedbacksImportados) partes.push(plural(r.feedbacksImportados, 'feedback', 'feedbacks'));
  if (r.seriesMantidasPortal)
    partes.push(
      plural(r.seriesMantidasPortal, 'série mantida do portal', 'séries mantidas do portal'),
    );
  return partes.length ? partes.join(', ') : 'Nada muda';
}
