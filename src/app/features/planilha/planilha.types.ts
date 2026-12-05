/**
 * Tipos da planilha, sem nada do Angular nem do ExcelJS (01-arquitetura §3).
 *
 * O leitor de .xlsx (`ler-xlsx.ts`) transforma o arquivo numa `PlanilhaBruta`: só as
 * células com valor, já normalizadas. O importador de cada versão do template trabalha
 * em cima dela, e ela também é o "bruto" guardado em `importacoes` para auditoria.
 */

/** Data sem hora, como o Sheets guarda ('AAAA-MM-DD'). */
export interface ValorData {
  readonly data: string;
}

/** Valor de uma célula: texto, número, booleano ou data. Células vazias não aparecem. */
export type ValorCelula = string | number | boolean | ValorData;

export interface AbaBruta {
  readonly nome: string;
  /** Endereço ("B15") → valor. Em faixa mesclada, só a primeira célula (canto superior esquerdo). */
  readonly celulas: Readonly<Record<string, ValorCelula>>;
}

export interface PlanilhaBruta {
  readonly arquivo: string;
  readonly abas: readonly AbaBruta[];
}

export type Levantamento = 'agachamento' | 'supino' | 'terra';

export type NivelAviso = 'info' | 'aviso';

/** Algo que o treinador deve saber na prévia. Não impede a importação. */
export interface AvisoPlanilha {
  readonly aba: string;
  /** Célula de referência ("Q53"), quando há uma. */
  readonly celula: string | null;
  readonly nivel: NivelAviso;
  readonly mensagem: string;
}

/** Problema que impede a leitura (layout diferente do esperado). */
export class ErroPlanilha extends Error {
  override readonly name = 'ErroPlanilha';

  constructor(
    mensagem: string,
    readonly aba: string | null = null,
    readonly celula: string | null = null,
  ) {
    super(mensagem);
  }

  /** "Aba "Planilha 1", célula C2: …" */
  get detalhe(): string {
    const onde = [
      this.aba ? `aba "${this.aba}"` : null,
      this.celula ? `célula ${this.celula}` : null,
    ].filter(Boolean);
    return onde.length ? `${onde.join(', ')}: ${this.message}` : this.message;
  }
}

export interface MarcaLida {
  readonly cargaKg: number;
  readonly reps: number;
  readonly texto: string;
}

export interface CabecalhoLido {
  readonly nomeAluno: string | null;
  readonly categoria: string | null;
  readonly e1rm: Readonly<Partial<Record<Levantamento, MarcaLida>>>;
  /** 'AAAA-MM-DD' */
  readonly data: string | null;
  readonly periodo: string | null;
  readonly objetivosCiclo: string | null;
}

export interface SerieLida {
  readonly numero: number;
  readonly cargaKg: number | null;
  readonly cargaTexto: string | null;
  readonly reps: number | null;
}

export interface ExercicioLido {
  /** 1…N na ordem da planilha. */
  readonly posicao: number;
  /** Linha da planilha (para a prévia apontar onde está). */
  readonly linha: number;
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
  /** Séries realizadas que vieram na planilha (histórico). */
  readonly series: readonly SerieLida[];
}

export interface FeedbackLido {
  readonly satisfacao: number | null;
  readonly dificuldade: number | null;
  readonly incomodo: boolean | null;
  readonly ritmoOk: boolean | null;
  readonly texto: string;
}

export interface DiaLido {
  /** Segunda = Dia 1 … Domingo = Dia 7. */
  readonly numero: number;
  /** Rótulo da planilha ("Segunda"). Só para a prévia. */
  readonly rotulo: string;
  readonly linha: number;
  readonly descanso: boolean;
  readonly comentarioTreinador: string | null;
  readonly exercicios: readonly ExercicioLido[];
  readonly feedback: FeedbackLido | null;
}

export interface SemanaLida {
  readonly aba: string;
  readonly numero: number;
  readonly cabecalho: CabecalhoLido;
  readonly dias: readonly DiaLido[];
  /** false = aba em branco (nenhum exercício). */
  readonly temConteudo: boolean;
}

export interface PlanilhaLida {
  readonly versaoTemplate: 'v2';
  readonly arquivo: string;
  readonly semanas: readonly SemanaLida[];
  /** Texto de "Recomendações" (aba Informações Relevantes), se houver. */
  readonly recomendacoes: string | null;
  /** Abas reconhecidas, mas não importadas (ex.: Planos de Competição). */
  readonly abasIgnoradas: readonly string[];
  readonly avisos: readonly AvisoPlanilha[];
}
