/**
 * Interpretação e formatação de cargas, repetições e RPE (pt-BR).
 * Funções puras, usadas pelo aluno e pelo painel.
 */

const NUMERO = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

/** 157.5 → "157,5". */
export function formatarNumero(valor: number): string {
  return NUMERO.format(valor);
}

/** Passo de arredondamento das anilhas (como nas fórmulas da planilha). */
export const PASSO_CARGA_KG = 2.5;

/** Arredonda para baixo no múltiplo de 2,5 kg (`FLOOR(x; 2,5)` da planilha). */
export function arredondarCarga(kg: number, passo = PASSO_CARGA_KG): number {
  return Math.floor(kg / passo + 1e-9) * passo;
}

export interface CargaLida {
  readonly cargaKg: number | null;
  readonly cargaTexto: string | null;
}

/**
 * Lê o que o aluno digitou no campo de peso.
 * "157,5" e "80kg" viram número; "PC", "ktb amarelo" ficam como texto; vazio vira nulo.
 */
export function lerCarga(entrada: string): CargaLida {
  const texto = entrada.trim();
  if (!texto) return { cargaKg: null, cargaTexto: null };
  const casou = /^(\d+(?:[.,]\d+)?)\s*(?:kg)?$/i.exec(texto);
  if (casou) {
    const kg = Number(casou[1].replace(',', '.'));
    if (Number.isFinite(kg)) return { cargaKg: kg, cargaTexto: null };
  }
  return { cargaKg: null, cargaTexto: texto };
}

/** Lê repetições: só inteiros ≥ 0; o resto vira nulo. */
export function lerReps(entrada: string): number | null {
  const texto = entrada.trim();
  if (!/^\d{1,3}$/.test(texto)) return null;
  return Number(texto);
}

/** Valor do campo de peso: número em pt-BR ou o texto original. */
export function cargaParaCampo(cargaKg: number | null, cargaTexto: string | null): string {
  if (cargaKg !== null) return formatarNumero(cargaKg);
  return cargaTexto ?? '';
}

/** Rótulo de carga para leitura: "80 kg", "PC" ou nulo. */
export function rotuloCarga(cargaKg: number | null, cargaTexto: string | null): string | null {
  if (cargaKg !== null) return `${formatarNumero(cargaKg)} kg`;
  return cargaTexto?.trim() || null;
}

/** "7", "6–7" ou nulo. */
export function rotuloRpe(rpeMin: number | null, rpeMax: number | null): string | null {
  if (rpeMin === null && rpeMax === null) return null;
  const min = rpeMin ?? rpeMax;
  const max = rpeMax ?? rpeMin;
  if (min === null || max === null) return null;
  return min === max ? formatarNumero(min) : `${formatarNumero(min)}–${formatarNumero(max)}`;
}

/** "8", "6 a 10", "15seg" ou nulo. */
export function rotuloReps(
  repsMin: number | null,
  repsMax: number | null,
  repsTexto: string | null,
): string | null {
  if (repsTexto?.trim()) return repsTexto.trim();
  if (repsMin === null && repsMax === null) return null;
  if (repsMin !== null && repsMax !== null && repsMin !== repsMax) return `${repsMin} a ${repsMax}`;
  return String(repsMin ?? repsMax);
}
