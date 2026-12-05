import { Levantamento, ValorCelula } from '../planilha.types';

/**
 * Entrada e saída do exportador v2 (TS puro, sem Angular nem ExcelJS).
 * Entrada: o que o portal sabe do aluno (Supabase é a fonte da verdade).
 * Saída: um "livro" descrito célula a célula, com estilo, mesclas e listas;
 * quem escreve o .xlsx de verdade é `escrever-xlsx.ts`.
 */

export interface SerieExportacao {
  readonly numero: number;
  readonly cargaKg: number | null;
  readonly cargaTexto: string | null;
  readonly reps: number | null;
}

export interface ExercicioExportacao {
  readonly nome: string;
  readonly seriesQtd: number | null;
  readonly seriesTexto: string | null;
  readonly repsMin: number | null;
  readonly repsMax: number | null;
  readonly repsTexto: string | null;
  readonly cargaKg: number | null;
  readonly cargaTexto: string | null;
  readonly rpeMin: number | null;
  readonly rpeMax: number | null;
  readonly equipamento: string | null;
  readonly videoUrl: string | null;
  readonly intervaloTexto: string | null;
  readonly series: readonly SerieExportacao[];
}

export interface FeedbackExportacao {
  readonly satisfacao: number | null;
  readonly dificuldade: number | null;
  readonly incomodo: boolean | null;
  readonly ritmoOk: boolean | null;
  readonly texto: string;
}

export interface DiaExportacao {
  /** Dia 1…7 (Segunda…Domingo na planilha). */
  readonly numero: number;
  readonly descanso: boolean;
  readonly comentario: string | null;
  readonly exercicios: readonly ExercicioExportacao[];
  readonly feedback: FeedbackExportacao | null;
}

export interface SemanaExportacao {
  readonly numero: number;
  /** 'AAAA-MM-DD' */
  readonly dataInicio: string | null;
  readonly periodo: string | null;
  readonly dias: readonly DiaExportacao[];
}

export interface MarcaExportacao {
  readonly cargaKg: number;
  readonly reps: number;
}

export interface PlanilhaExportacao {
  readonly treinador: string | null;
  readonly aluno: { readonly nome: string; readonly categoria: string | null };
  readonly e1rm: Readonly<Partial<Record<Levantamento, MarcaExportacao>>>;
  readonly objetivosCiclo: string | null;
  readonly semanas: readonly SemanaExportacao[];
  readonly recomendacoes: string | null;
}

/** Estilos usados pelo exportador (o escritor traduz para fonte/cor/borda do ExcelJS). */
export type EstiloCelula =
  | 'marca'
  | 'titulo'
  | 'rotulo'
  | 'valor'
  | 'cabecalho'
  | 'subcabecalho'
  | 'exercicio'
  | 'celula'
  | 'celulaTexto'
  | 'feedbackRotulo'
  | 'feedbackValor'
  | 'textoLivre'
  | 'rpeNota'
  | 'rpeDescricao'
  | 'faixa';

export interface ListaSuspensa {
  readonly celulas: readonly string[];
  readonly opcoes: readonly string[];
}

/**
 * Como usar a planilha modelo do Miguel (public/modelos) ao escrever a aba.
 * Com `linhas`: aba nova com estilos, larguras e logo do modelo, linha a linha.
 * Sem `linhas`: a aba do modelo inteira, com `sobrescrever` escrito por cima.
 */
export interface ModeloAba {
  /** Nome da aba no modelo. */
  readonly aba: string;
  /** Linha da saída → linha do modelo cujo estilo ela copia. */
  readonly linhas?: Readonly<Record<number, number>>;
  /** Células escritas por cima do modelo; sem valor em `celulas`, a célula fica vazia. */
  readonly sobrescrever?: readonly string[];
  /** Linhas de exercício: ganham altura quando o texto quebra (ex.: "3 idas e 2 voltas"). */
  readonly linhasDeTexto?: readonly number[];
  /** Células do modelo que não recebem valor da exportação (ex.: A1, onde fica a logo). */
  readonly ignorar?: readonly string[];
}

export interface AbaExportacao {
  readonly nome: string;
  /** Endereço ("B15") → valor. Só células preenchidas. */
  readonly celulas: Readonly<Record<string, ValorCelula>>;
  /** Endereço → estilo (inclusive células vazias que só têm fundo). */
  readonly estilos: Readonly<Record<string, EstiloCelula>>;
  /** Faixas mescladas ("B15:S15"). */
  readonly mesclas: readonly string[];
  /** Letra da coluna → largura (unidades do Excel). */
  readonly larguras: Readonly<Record<string, number>>;
  /** Células com formato texto (para o Sheets não virar "6-7" em data). */
  readonly comoTexto: readonly string[];
  readonly listas: readonly ListaSuspensa[];
  /** Presente quando a aba tem correspondente na planilha modelo. */
  readonly modelo?: ModeloAba;
}

export interface LivroExportacao {
  readonly abas: readonly AbaExportacao[];
  /** O que não coube no layout (ex.: Dia 8 em diante). */
  readonly avisos: readonly string[];
}
