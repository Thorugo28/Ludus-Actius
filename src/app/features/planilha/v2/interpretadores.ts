import { ehData, normalizar, texto } from '../celulas';
import { MarcaLida, ValorCelula } from '../planilha.types';

/**
 * Interpretadores dos campos livres da planilha v2 (especificação, "Interpretação de valores").
 * Todos são funções puras: recebem o valor da célula e devolvem o valor interpretado
 * mais o texto original (o modelo guarda os dois). Quando algo merece aviso, vem em `aviso`.
 */

const NUMERO = String.raw`(\d+(?:[.,]\d+)?)`;
const SEPARADOR_FAIXA = String.raw`\s*(?:a|-|–|—|/|até)\s*`;

/** "157,5" → 157.5; "122.5" → 122.5. Nulo se não for só número. */
export function numeroBr(s: string): number | null {
  const t = s.trim();
  if (!new RegExp(`^${NUMERO}$`).test(t)) return null;
  return Number(t.replace(',', '.'));
}

function arredondar(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Dia e mês de uma data 'AAAA-MM-DD'. */
function diaMes(iso: string): { dia: number; mes: number } {
  const [, mes, dia] = iso.split('-').map(Number);
  return { dia, mes };
}

export interface Carga {
  readonly kg: number | null;
  readonly texto: string | null;
}

/**
 * Peso: 165 → 165 kg; "80kg" / "157,5" → número (texto original mantido quando tem unidade);
 * "PC", "ktb amarelo", "50/50/75", "bola de 6kg" → só texto.
 */
export function lerCarga(v: ValorCelula | undefined): Carga {
  if (v === undefined) return { kg: null, texto: null };
  if (typeof v === 'number') return { kg: arredondar(v), texto: null };
  const t = texto(v);
  if (t === null) return { kg: null, texto: null };
  const soNumero = numeroBr(t);
  if (soNumero !== null) return { kg: soNumero, texto: null };
  const comUnidade = new RegExp(`^${NUMERO}\\s*(?:kg|kgs|quilos?)$`, 'i').exec(t);
  if (comUnidade) return { kg: Number(comUnidade[1].replace(',', '.')), texto: t };
  return { kg: null, texto: t };
}

export interface Faixa {
  readonly min: number | null;
  readonly max: number | null;
  readonly texto: string | null;
  readonly aviso?: string;
}

const FAIXA_VAZIA: Faixa = { min: null, max: null, texto: null };

function inteiro(n: number): boolean {
  return Number.isInteger(n) && n >= 0;
}

/** Repetições: 8; "6 a 10" / "6-10" → faixa; "15seg" → só texto. Data (o Sheets virou "6-10" em 06/10) → faixa, com aviso. */
export function lerReps(v: ValorCelula | undefined): Faixa {
  if (v === undefined) return FAIXA_VAZIA;
  if (typeof v === 'number') {
    return inteiro(v)
      ? { min: v, max: v, texto: null }
      : { min: null, max: null, texto: String(v) };
  }
  if (ehData(v)) {
    const { dia, mes } = diaMes(v.data);
    return {
      min: dia,
      max: mes,
      texto: `${dia} a ${mes}`,
      aviso: `Repetições viraram data no Sheets; lidas como ${dia} a ${mes}.`,
    };
  }
  const t = texto(v);
  if (t === null) return FAIXA_VAZIA;
  if (/^\d+$/.test(t)) return { min: Number(t), max: Number(t), texto: null };
  const faixa = new RegExp(`^(\\d+)${SEPARADOR_FAIXA}(\\d+)$`, 'i').exec(t);
  if (faixa) {
    const [a, b] = [Number(faixa[1]), Number(faixa[2])];
    return { min: Math.min(a, b), max: Math.max(a, b), texto: t };
  }
  return { min: null, max: null, texto: t };
}

export interface Series {
  readonly qtd: number | null;
  readonly texto: string | null;
  /** Quando a coluna Séries vem como "4x8", as repetições saem daqui. */
  readonly reps: Faixa | null;
}

/** Séries: 3; "4x8" → 4 séries de 8; "3x8 a 10"; "3 idas e 2 voltas" → só texto. */
export function lerSeries(v: ValorCelula | undefined): Series {
  if (v === undefined) return { qtd: null, texto: null, reps: null };
  if (typeof v === 'number') {
    return inteiro(v)
      ? { qtd: v, texto: null, reps: null }
      : { qtd: null, texto: String(v), reps: null };
  }
  const t = texto(v);
  if (t === null) return { qtd: null, texto: null, reps: null };
  if (/^\d+$/.test(t)) return { qtd: Number(t), texto: null, reps: null };
  const sxr = new RegExp(`^(\\d+)\\s*[x×]\\s*(\\d+)(?:${SEPARADOR_FAIXA}(\\d+))?$`, 'i').exec(t);
  if (sxr) {
    const min = Number(sxr[2]);
    const max = sxr[3] ? Number(sxr[3]) : min;
    return { qtd: Number(sxr[1]), texto: t, reps: { min, max, texto: null } };
  }
  return { qtd: null, texto: t, reps: null };
}

export interface Rpe {
  readonly min: number | null;
  readonly max: number | null;
  readonly aviso?: string;
}

function rpeValido(n: number): boolean {
  return n >= 0 && n <= 10;
}

/**
 * RPE alvo: 7; "7,5"; "6-7" / "6 a 7" → faixa. Faixa que o Sheets transformou em data
 * (06/07 = 6 de julho) volta a ser 6-7, com aviso.
 */
export function lerRpe(v: ValorCelula | undefined): Rpe {
  if (v === undefined) return { min: null, max: null };
  if (typeof v === 'number') {
    return rpeValido(v)
      ? { min: v, max: v }
      : { min: null, max: null, aviso: `RPE ${v} fora da escala (0 a 10); ignorado.` };
  }
  if (ehData(v)) {
    const { dia, mes } = diaMes(v.data);
    if (rpeValido(dia) && rpeValido(mes) && dia <= mes) {
      return {
        min: dia,
        max: mes,
        aviso: `RPE virou data no Sheets (${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}); lido como ${dia}-${mes}.`,
      };
    }
    return {
      min: null,
      max: null,
      aviso: `RPE em formato de data (${v.data}) não reconhecido; ignorado.`,
    };
  }
  const t = texto(v);
  if (t === null) return { min: null, max: null };
  const unico = numeroBr(t);
  if (unico !== null && rpeValido(unico)) return { min: unico, max: unico };
  const faixa = new RegExp(`^${NUMERO}${SEPARADOR_FAIXA}${NUMERO}$`, 'i').exec(t);
  if (faixa) {
    const a = Number(faixa[1].replace(',', '.'));
    const b = Number(faixa[2].replace(',', '.'));
    if (rpeValido(a) && rpeValido(b)) return { min: Math.min(a, b), max: Math.max(a, b) };
  }
  return { min: null, max: null, aviso: `RPE "${t}" não reconhecido; ignorado.` };
}

/** Repetições feitas numa série: 8 ou "8". Outro texto → nulo (com o texto para o aviso). */
export function lerRepsFeitas(v: ValorCelula | undefined): {
  reps: number | null;
  invalido: string | null;
} {
  if (v === undefined) return { reps: null, invalido: null };
  if (typeof v === 'number' && inteiro(v)) return { reps: v, invalido: null };
  const t = texto(v);
  if (t === null) return { reps: null, invalido: null };
  if (/^\d+$/.test(t)) return { reps: Number(t), invalido: null };
  return { reps: null, invalido: t };
}

/** E1RM do cabeçalho: "205x1", "157,5x1", "205 kg x 2", 205 (= 1 repetição). */
export function lerE1rm(v: ValorCelula | undefined): MarcaLida | null {
  if (v === undefined) return null;
  if (typeof v === 'number')
    return v > 0 ? { cargaKg: arredondar(v), reps: 1, texto: String(v) } : null;
  const t = texto(v);
  if (t === null) return null;
  const m = new RegExp(`^${NUMERO}\\s*(?:kg)?\\s*(?:[x×]\\s*(\\d+))?$`, 'i').exec(t);
  if (!m) return null;
  const reps = m[2] ? Number(m[2]) : 1;
  const cargaKg = Number(m[1].replace(',', '.'));
  return cargaKg > 0 && reps >= 1 ? { cargaKg, reps, texto: t } : null;
}

/** Data do cabeçalho: data do Sheets ou texto "23/11/2026" → 'AAAA-MM-DD'. */
export function lerData(v: ValorCelula | undefined): string | null {
  if (v === undefined) return null;
  if (ehData(v)) return v.data;
  const t = texto(v);
  if (t === null) return null;
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : null;
}

/** Nota 1 a 5 das perguntas de feedback. */
export function lerNota(v: ValorCelula | undefined): number | null {
  const n = typeof v === 'number' ? v : v === undefined ? null : numeroBr(texto(v) ?? '');
  return n !== null && Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;
}

/** "Sim" / "Não" das perguntas de feedback. */
export function lerSimNao(v: ValorCelula | undefined): boolean | null {
  if (typeof v === 'boolean') return v;
  const t = normalizar(v);
  if (t === 'sim' || t === 's') return true;
  if (t === 'nao' || t === 'n') return false;
  return null;
}
