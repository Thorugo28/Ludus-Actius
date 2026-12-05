import { AbaBruta, ValorCelula, ValorData } from './planilha.types';

/** "A" → 1, "AB" → 28. */
export function indiceColuna(letras: string): number {
  let n = 0;
  for (const c of letras.toUpperCase()) n = n * 26 + (c.charCodeAt(0) - 64);
  return n;
}

/** 1 → "A", 28 → "AB". */
export function letraColuna(indice: number): string {
  let s = '';
  for (let n = indice; n > 0; n = Math.floor((n - 1) / 26)) {
    s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  }
  return s;
}

export function endereco(coluna: number, linha: number): string {
  return `${letraColuna(coluna)}${linha}`;
}

/** "B15" → { coluna: 2, linha: 15 } */
export function separarEndereco(end: string): { coluna: number; linha: number } {
  const m = /^([A-Z]+)(\d+)$/i.exec(end);
  if (!m) throw new Error(`Endereço de célula inválido: ${end}`);
  return { coluna: indiceColuna(m[1]), linha: Number(m[2]) };
}

export function ehData(v: ValorCelula | undefined): v is ValorData {
  return typeof v === 'object' && v !== null && 'data' in v;
}

/** Minúsculas, sem acento, espaços (e quebras de linha) colapsados. Para comparar rótulos. */
export function normalizar(v: ValorCelula | undefined | null): string {
  if (v === undefined || v === null) return '';
  const texto = ehData(v) ? v.data : String(v);
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Texto da célula sem espaços nas pontas; nulo se vazia. Data vira 'AAAA-MM-DD'. */
export function texto(v: ValorCelula | undefined): string | null {
  if (v === undefined) return null;
  const s = (ehData(v) ? v.data : String(v)).trim();
  return s === '' ? null : s;
}

/** Acesso às células de uma aba por coluna/linha numéricas. */
export class Grade {
  readonly ultimaLinha: number;

  constructor(readonly aba: AbaBruta) {
    let maior = 0;
    for (const end of Object.keys(aba.celulas)) {
      maior = Math.max(maior, separarEndereco(end).linha);
    }
    this.ultimaLinha = maior;
  }

  get nome(): string {
    return this.aba.nome;
  }

  valor(coluna: number, linha: number): ValorCelula | undefined {
    return this.aba.celulas[endereco(coluna, linha)];
  }

  /** Colunas com valor numa linha, em ordem. */
  colunasDaLinha(linha: number): number[] {
    return Object.keys(this.aba.celulas)
      .map(separarEndereco)
      .filter((e) => e.linha === linha)
      .map((e) => e.coluna)
      .sort((a, b) => a - b);
  }

  /** Primeira célula (linha a linha, da esquerda para a direita) cujo rótulo satisfaz o teste. */
  procurar(
    teste: (rotulo: string) => boolean,
    limites: { linhaDe?: number; linhaAte?: number } = {},
  ): { coluna: number; linha: number } | null {
    const achadas = Object.keys(this.aba.celulas)
      .map(separarEndereco)
      .filter(
        (e) =>
          e.linha >= (limites.linhaDe ?? 1) &&
          e.linha <= (limites.linhaAte ?? Number.MAX_SAFE_INTEGER) &&
          teste(normalizar(this.valor(e.coluna, e.linha))),
      )
      .sort((a, b) => a.linha - b.linha || a.coluna - b.coluna);
    return achadas[0] ?? null;
  }
}
