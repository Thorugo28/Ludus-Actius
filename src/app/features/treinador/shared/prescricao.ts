import { lerCarga, lerReps, lerRpe, lerSeries } from '@features/planilha/v2/interpretadores';
import { ExercicioPrescrito, SerieRealizada } from '@shared/types/treino';
import { formatarNumero, rotuloCarga, rotuloReps, rotuloRpe } from '@shared/utils/cargas';
import { AjustePrescricao } from '../data/painel.types';

/**
 * Textos da prescrição no painel e o formulário de "ajuste pequeno" (funções puras).
 * O ajuste usa os mesmos interpretadores da importação: o treinador digita como na planilha.
 */

type Prescricao = Pick<
  ExercicioPrescrito,
  | 'seriesQtd'
  | 'seriesTexto'
  | 'repsMin'
  | 'repsMax'
  | 'repsTexto'
  | 'cargaKg'
  | 'cargaTexto'
  | 'rpeMin'
  | 'rpeMax'
>;

/** "5 × 3", "4x8", "3 × 6 a 10", "4", "40seg" ou "—". */
export function textoSeriesReps(p: Prescricao): string {
  const reps = rotuloReps(p.repsMin, p.repsMax, p.repsTexto);
  if (p.seriesTexto) {
    return p.seriesQtd !== null || !reps ? p.seriesTexto : `${p.seriesTexto} × ${reps}`;
  }
  if (p.seriesQtd !== null && reps) return `${p.seriesQtd} × ${reps}`;
  return p.seriesQtd?.toString() ?? reps ?? '—';
}

/** "150 kg", "PC" ou nulo. */
export function textoCarga(p: Pick<Prescricao, 'cargaKg' | 'cargaTexto'>): string | null {
  // Texto original com unidade ("80kg") aparece como foi escrito.
  return p.cargaTexto?.trim() || rotuloCarga(p.cargaKg, null);
}

export function textoRpe(p: Pick<Prescricao, 'rpeMin' | 'rpeMax'>): string | null {
  return rotuloRpe(p.rpeMin, p.rpeMax);
}

/** "150×3", "PC×40", "?×8". */
export function textoSerieFeita(s: SerieRealizada): string {
  const peso = s.cargaTexto ?? (s.cargaKg === null ? '?' : formatarNumero(s.cargaKg));
  return `${peso}×${s.reps ?? '?'}`;
}

export interface CamposPrescricao {
  nome: string;
  series: string;
  reps: string;
  carga: string;
  rpe: string;
  equipamento: string;
  intervalo: string;
}

/** Prescrição → textos do formulário, como estariam na planilha. */
export function camposDaPrescricao(p: ExercicioPrescrito): CamposPrescricao {
  const reps =
    p.repsTexto ??
    (p.repsMin === null
      ? ''
      : p.repsMax === null || p.repsMax === p.repsMin
        ? String(p.repsMin)
        : `${p.repsMin} a ${p.repsMax}`);
  const rpe =
    p.rpeMin === null
      ? ''
      : p.rpeMax === null || p.rpeMax === p.rpeMin
        ? formatarNumero(p.rpeMin)
        : `${formatarNumero(p.rpeMin)}-${formatarNumero(p.rpeMax)}`;
  return {
    nome: p.nome,
    series: p.seriesTexto ?? p.seriesQtd?.toString() ?? '',
    reps: p.seriesTexto && /x/i.test(p.seriesTexto) && !p.repsTexto ? '' : reps,
    carga: p.cargaTexto ?? (p.cargaKg === null ? '' : formatarNumero(p.cargaKg)),
    rpe,
    equipamento: p.equipamento ?? '',
    intervalo: p.intervaloTexto ?? '',
  };
}

export type ResultadoAjuste =
  | { readonly ok: true; readonly ajuste: AjustePrescricao }
  | { readonly ok: false; readonly campo: keyof CamposPrescricao; readonly mensagem: string };

/** Textos do formulário → ajuste da prescrição (mesma leitura da planilha). */
export function interpretarCampos(c: CamposPrescricao): ResultadoAjuste {
  const vazio = (t: string) => (t.trim() === '' ? undefined : t.trim());
  const nome = c.nome.trim();
  if (!nome) return { ok: false, campo: 'nome', mensagem: 'Informe o nome do exercício.' };

  const series = lerSeries(vazio(c.series));
  let reps = lerReps(vazio(c.reps));
  if (reps.min === null && reps.texto === null && series.reps) reps = series.reps;
  const rpe = lerRpe(vazio(c.rpe));
  if (rpe.aviso) {
    return { ok: false, campo: 'rpe', mensagem: 'Use um RPE de 0 a 10, como 7, 7,5 ou 6-7.' };
  }
  const carga = lerCarga(vazio(c.carga));
  const texto = (t: string) => vazio(t) ?? null;

  return {
    ok: true,
    ajuste: {
      nome,
      seriesQtd: series.qtd,
      seriesTexto: series.texto,
      repsMin: reps.min,
      repsMax: reps.max,
      repsTexto: reps.texto,
      cargaKg: carga.kg,
      cargaTexto: carga.texto,
      rpeMin: rpe.min,
      rpeMax: rpe.max,
      equipamento: texto(c.equipamento),
      intervaloTexto: texto(c.intervalo),
    },
  };
}
