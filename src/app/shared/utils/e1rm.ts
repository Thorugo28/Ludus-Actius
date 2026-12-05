/**
 * E1RM (1RM estimado) a partir de carga × repetições × RPE.
 *
 * Padrão provisório: tabela de RPE do RTS (Mike Tuchscherer), reps 1–10 e RPE 6,5–10.
 * O Miguel vai passar a forma exata que usa (dúvida 11 da especificação): para trocar,
 * mude só `TABELA_RPE` (ou `percentualDo1rm`). O resto do app não conhece a fórmula.
 *
 * O E1RM calculado é só referência: o E1RM que o treinador informa (cabeçalho da
 * planilha ou "de cabeça" no painel) sempre tem prioridade (ver `shared/evolucao`).
 */

/**
 * % do 1RM por RPE (linhas) e repetições (colunas 1…10).
 * Fonte: tabela de RPE do RTS (Reactive Training Systems).
 */
export const TABELA_RPE: Readonly<Record<string, readonly number[]>> = {
  '10': [100, 95.5, 92.2, 89.2, 86.3, 83.7, 81.1, 78.6, 76.2, 73.9],
  '9.5': [97.8, 93.9, 90.7, 87.8, 85.0, 82.4, 79.9, 77.4, 75.1, 72.3],
  '9': [95.5, 92.2, 89.2, 86.3, 83.7, 81.1, 78.6, 76.2, 73.9, 70.7],
  '8.5': [93.9, 90.7, 87.8, 85.0, 82.4, 79.9, 77.4, 75.1, 72.3, 69.4],
  '8': [92.2, 89.2, 86.3, 83.7, 81.1, 78.6, 76.2, 73.9, 70.7, 68.0],
  '7.5': [90.7, 87.8, 85.0, 82.4, 79.9, 77.4, 75.1, 72.3, 69.4, 66.7],
  '7': [89.2, 86.3, 83.7, 81.1, 78.6, 76.2, 73.9, 70.7, 68.0, 65.3],
  '6.5': [87.8, 85.0, 82.4, 79.9, 77.4, 75.1, 72.3, 69.4, 66.7, 64.0],
};

/** Nome curto do método, mostrado nas telas ("estimado pela tabela RTS"). */
export const METODO_E1RM = 'tabela de RPE (RTS)';

/** RPE usado quando a carga × reps é uma marca máxima (ex.: cabeçalho "170×4"). */
export const RPE_MAXIMO = 10;

/** Arredonda para o meio ponto mais próximo (7,3 → 7,5). */
function meioPonto(rpe: number): number {
  return Math.round(rpe * 2) / 2;
}

/** % do 1RM para reps × RPE, ou nulo fora da tabela. */
export function percentualDo1rm(reps: number, rpe: number): number | null {
  if (!Number.isInteger(reps) || reps < 1) return null;
  const linha = TABELA_RPE[String(meioPonto(rpe))];
  return linha?.[reps - 1] ?? null;
}

/** E1RM em kg (1 casa decimal), ou nulo quando não dá para estimar. */
export function estimarE1rm(
  cargaKg: number | null,
  reps: number | null,
  rpe: number | null,
): number | null {
  if (cargaKg === null || reps === null || rpe === null || cargaKg <= 0) return null;
  if (reps === 1 && meioPonto(rpe) === RPE_MAXIMO) return cargaKg;
  const pct = percentualDo1rm(reps, rpe);
  return pct === null ? null : Math.round((cargaKg / (pct / 100)) * 10) / 10;
}

/**
 * RPE de referência de uma prescrição: o alvo, ou o meio da faixa ("7–8" → 7,5).
 * O aluno não registra RPE; usamos o que o treinador prescreveu.
 */
export function rpeDaPrescricao(rpeMin: number | null, rpeMax: number | null): number | null {
  const min = rpeMin ?? rpeMax;
  const max = rpeMax ?? rpeMin;
  if (min === null || max === null) return null;
  return meioPonto((min + max) / 2);
}

/** E1RM de uma marca do treinador (cabeçalho "205×1" ou "170×4", tratada como máxima). */
export function e1rmDeMarca(cargaKg: number, reps: number, e1rmKg: number | null): number {
  if (e1rmKg !== null) return e1rmKg;
  return estimarE1rm(cargaKg, reps, RPE_MAXIMO) ?? cargaKg;
}
