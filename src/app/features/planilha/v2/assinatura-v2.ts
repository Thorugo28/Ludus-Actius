import { Grade, endereco, normalizar } from '../celulas';
import { ErroPlanilha } from '../planilha.types';

/**
 * Assinatura do template v2 (especificação, importação passo 2). Se não bater, a
 * importação para e diz qual célula mudou.
 */

export const VERSAO_TEMPLATE = 'v2';

/**
 * Nos Comentários do dia, o exportador põe depois deste rótulo as séries da 6ª em diante
 * (a planilha só tem 5 colunas). O importador corta o trecho: elas já estão no portal.
 */
export const MARCADOR_SERIES_EXTRAS = 'Séries extras (registradas no portal):';

/** Tira do comentário o trecho de séries extras que o exportador acrescentou. */
export function semSeriesExtras(comentario: string | null): string | null {
  if (comentario === null) return null;
  const i = comentario.indexOf(MARCADOR_SERIES_EXTRAS);
  if (i < 0) return comentario;
  const resto = comentario.slice(0, i).trim();
  return resto === '' ? null : resto;
}

/** Título que todo template da Ludus tem em C2 ("Ludus Actius - Preparação física"). */
export const CELULA_TITULO = 'C2';

/** Nomes dos dias na coluna B, na ordem em que viram Dia 1…7. */
export const NOMES_DOS_DIAS = [
  'segunda',
  'terca',
  'quarta',
  'quinta',
  'sexta',
  'sabado',
  'domingo',
];

/** Rótulos obrigatórios no cabeçalho de cada bloco de dia (linha L+1). */
export const COLUNAS_OBRIGATORIAS = ['exercicios', 'series', 'repeticoes', 'peso', 'rpe'] as const;
export const COLUNAS_OPCIONAIS = ['equipamento', 'video', 'tempo de intervalo'] as const;

export type ColunaDoDia =
  (typeof COLUNAS_OBRIGATORIAS)[number] | (typeof COLUNAS_OPCIONAIS)[number];

/** Colunas de um bloco de dia, achadas pelo rótulo do cabeçalho. */
export interface MapaColunas {
  readonly campos: Readonly<Partial<Record<ColunaDoDia, number>>>;
  /** Série N → coluna do peso (as repetições ficam na coluna seguinte). */
  readonly series: readonly { readonly numero: number; readonly coluna: number }[];
}

/** "Segunda", "Segunda-feira", "SÁBADO" → índice 0…6. -1 se não for nome de dia. */
export function indiceDoDia(rotulo: string): number {
  const base = rotulo.replace(/-feira$/, '').trim();
  return NOMES_DOS_DIAS.indexOf(base);
}

export function conferirTitulo(grade: Grade): void {
  const titulo = normalizar(grade.aba.celulas[CELULA_TITULO]);
  if (!titulo.startsWith('ludus actius')) {
    throw new ErroPlanilha(
      'esperava o título "Ludus Actius - …". Confira se é a planilha de treinamento v2.',
      grade.nome,
      CELULA_TITULO,
    );
  }
}

/** Lê a linha de cabeçalho do bloco de dia e confere os rótulos obrigatórios. */
export function mapearColunas(grade: Grade, linhaCabecalho: number): MapaColunas {
  const campos: Partial<Record<ColunaDoDia, number>> = {};
  const series: { numero: number; coluna: number }[] = [];
  for (const coluna of grade.colunasDaLinha(linhaCabecalho)) {
    const rotulo = normalizar(grade.valor(coluna, linhaCabecalho));
    const serie = /^serie (\d+)$/.exec(rotulo);
    if (serie) {
      series.push({ numero: Number(serie[1]), coluna });
      continue;
    }
    const conhecido = [...COLUNAS_OBRIGATORIAS, ...COLUNAS_OPCIONAIS].find((c) => c === rotulo);
    if (conhecido && campos[conhecido] === undefined) campos[conhecido] = coluna;
  }

  for (const obrigatoria of COLUNAS_OBRIGATORIAS) {
    if (campos[obrigatoria] === undefined) {
      throw new ErroPlanilha(
        `cabeçalho do dia sem a coluna "${ROTULOS[obrigatoria]}".`,
        grade.nome,
        endereco(2, linhaCabecalho),
      );
    }
  }
  if (series.length === 0) {
    throw new ErroPlanilha(
      'cabeçalho do dia sem as colunas "Série 1…5".',
      grade.nome,
      endereco(2, linhaCabecalho),
    );
  }
  series.sort((a, b) => a.numero - b.numero);
  return { campos, series };
}

const ROTULOS: Record<(typeof COLUNAS_OBRIGATORIAS)[number], string> = {
  exercicios: 'Exercícios',
  series: 'Séries',
  repeticoes: 'Repetições',
  peso: 'Peso',
  rpe: 'RPE',
};
