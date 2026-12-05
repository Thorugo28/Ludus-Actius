import { SerieRealizada } from '@shared/types/treino';
import { estimarE1rm, rpeDaPrescricao } from '@shared/utils/e1rm';
import { formatarNumero } from '@shared/utils/cargas';
import { GrupoExercicio, RegistroExercicio } from './evolucao.types';

/** Filtro de período (na URL como `?periodo=`). */
export const PERIODOS = ['4s', '3m', '6m', '1a', 'tudo'] as const;
export type Periodo = (typeof PERIODOS)[number];

export const ROTULOS_PERIODO: Readonly<Record<Periodo, string>> = {
  '4s': '4 semanas',
  '3m': '3 meses',
  '6m': '6 meses',
  '1a': '1 ano',
  tudo: 'Tudo',
};

function iso(d: Date): string {
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

/** Primeiro dia ('AAAA-MM-DD') do período, ou nulo para "Tudo". */
export function inicioDoPeriodo(periodo: Periodo, hoje: Date = new Date()): string | null {
  const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  switch (periodo) {
    case '4s':
      d.setDate(d.getDate() - 28);
      break;
    case '3m':
      d.setMonth(d.getMonth() - 3);
      break;
    case '6m':
      d.setMonth(d.getMonth() - 6);
      break;
    case '1a':
      d.setFullYear(d.getFullYear() - 1);
      break;
    case 'tudo':
      return null;
  }
  return iso(d);
}

/** Registros sem data só entram em "Tudo" (não dá para saber se estão no período). */
export function filtrarPorPeriodo<T extends { readonly data: string | null }>(
  itens: readonly T[],
  periodo: Periodo,
  hoje: Date = new Date(),
): T[] {
  const inicio = inicioDoPeriodo(periodo, hoje);
  if (inicio === null) return [...itens];
  return itens.filter((i) => i.data !== null && i.data >= inicio);
}

/** Mais recente primeiro; sem data no fim, pela ordem da semana. */
export function compararRecentePrimeiro(a: RegistroExercicio, b: RegistroExercicio): number {
  if (a.data !== b.data) {
    if (a.data === null) return 1;
    if (b.data === null) return -1;
    return a.data < b.data ? 1 : -1;
  }
  return b.semanaNumero - a.semanaNumero || b.diaNumero - a.diaNumero || b.posicao - a.posicao;
}

export interface ResumoGrupo {
  readonly grupo: GrupoExercicio;
  /** Quantas vezes apareceu com registro. */
  readonly sessoes: number;
  readonly ultimaData: string | null;
  /** Nomes como vieram da planilha (quando o catálogo junta mais de um). */
  readonly nomes: readonly string[];
}

/** Um item por exercício (grupo), o feito mais recentemente primeiro. */
export function resumirGrupos(registros: readonly RegistroExercicio[]): ResumoGrupo[] {
  const ordenados = [...registros].sort(compararRecentePrimeiro);
  const mapa = new Map<
    string,
    { grupo: GrupoExercicio; sessoes: number; ultimaData: string | null; nomes: Set<string> }
  >();
  for (const r of ordenados) {
    const atual = mapa.get(r.grupo.chave);
    if (atual) {
      atual.sessoes++;
      atual.nomes.add(r.nomeOriginal.trim());
    } else {
      mapa.set(r.grupo.chave, {
        grupo: r.grupo,
        sessoes: 1,
        ultimaData: r.data,
        nomes: new Set([r.nomeOriginal.trim()]),
      });
    }
  }
  return [...mapa.values()].map((g) => ({ ...g, nomes: [...g.nomes] }));
}

/** Série com carga em kg e reps (as únicas que entram em melhor série e E1RM). */
function serieMedida(s: SerieRealizada): s is SerieRealizada & { cargaKg: number; reps: number } {
  return s.cargaKg !== null && s.reps !== null && s.reps > 0;
}

/** Maior carga; empate, mais repetições. */
export function melhorSerie(series: readonly SerieRealizada[]): SerieRealizada | null {
  let melhor: SerieRealizada | null = null;
  for (const s of series.filter(serieMedida)) {
    if (
      !melhor ||
      s.cargaKg! > melhor.cargaKg! ||
      (s.cargaKg === melhor.cargaKg && s.reps! > melhor.reps!)
    ) {
      melhor = s;
    }
  }
  return melhor;
}

/** Maior E1RM estimado das séries, usando o RPE prescrito. Nulo sem RPE ou sem kg. */
export function e1rmDoRegistro(
  r: RegistroExercicio,
): { e1rmKg: number; serie: SerieRealizada; rpe: number } | null {
  const rpe = rpeDaPrescricao(r.prescricao.rpeMin, r.prescricao.rpeMax);
  if (rpe === null) return null;
  let melhor: { e1rmKg: number; serie: SerieRealizada; rpe: number } | null = null;
  for (const s of r.series.filter(serieMedida)) {
    const e1rmKg = estimarE1rm(s.cargaKg, s.reps, rpe);
    if (e1rmKg !== null && (!melhor || e1rmKg > melhor.e1rmKg)) melhor = { e1rmKg, serie: s, rpe };
  }
  return melhor;
}

/** "140 × 6". Carga em texto ("PC") quando não é número. */
export function textoSerie(s: Pick<SerieRealizada, 'cargaKg' | 'cargaTexto' | 'reps'>): string {
  const carga = s.cargaKg !== null ? formatarNumero(s.cargaKg) : s.cargaTexto?.trim() || '—';
  return `${carga} × ${s.reps ?? '—'}`;
}

export interface ResumoExercicio {
  readonly sessoes: number;
  readonly melhor: { readonly serie: SerieRealizada; readonly data: string | null } | null;
  readonly ultima: string | null;
}

/** Números do topo do histórico de um exercício. Registros já filtrados e ordenados. */
export function resumirExercicio(registros: readonly RegistroExercicio[]): ResumoExercicio {
  let melhor: ResumoExercicio['melhor'] = null;
  for (const r of registros) {
    const s = melhorSerie(r.series);
    if (
      s &&
      (!melhor ||
        s.cargaKg! > melhor.serie.cargaKg! ||
        (s.cargaKg === melhor.serie.cargaKg && s.reps! > melhor.serie.reps!))
    ) {
      melhor = { serie: s, data: r.data };
    }
  }
  return { sessoes: registros.length, melhor, ultima: registros[0]?.data ?? null };
}
