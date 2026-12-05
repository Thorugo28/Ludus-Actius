import { Levantamento, SerieRealizada } from '@shared/types/treino';

/**
 * Modelos do histórico e da evolução (etapa 6). Ficam em `shared` porque a área
 * do aluno e o painel do treinador mostram a mesma coisa (o painel, por aluno).
 */

/** De onde veio uma marca de E1RM (`marcas_1rm.origem`). */
export type OrigemMarca = 'manual' | 'cabecalho' | 'calculado' | 'treino' | 'competicao';

/** Marca de E1RM gravada no banco (informada pelo treinador ou vinda da planilha). */
export interface MarcaE1rm {
  readonly id: string;
  readonly levantamento: Levantamento;
  /** E1RM em kg (já resolvido: o informado ou o calculado da carga × reps). */
  readonly e1rmKg: number;
  readonly cargaKg: number;
  readonly reps: number;
  /** 'AAAA-MM-DD' */
  readonly data: string;
  readonly origem: OrigemMarca;
  readonly observacao: string | null;
  readonly semanaNumero: number | null;
}

/** Grupo de exercícios do histórico: um item do catálogo ou um nome solto. */
export interface GrupoExercicio {
  /** `cat:<id>` (catálogo) ou `nome:<normalizado>` (nome solto). Vai para a URL. */
  readonly chave: string;
  readonly nome: string;
  readonly levantamentoBase: Levantamento | null;
}

/** Uma vez que o exercício apareceu num dia de treino, com o que o aluno registrou. */
export interface RegistroExercicio {
  readonly exercicioId: string;
  readonly grupo: GrupoExercicio;
  readonly nomeOriginal: string;
  readonly semanaId: string;
  readonly semanaNumero: number;
  readonly cicloNome: string | null;
  readonly diaNumero: number;
  readonly posicao: number;
  /** 'AAAA-MM-DD' ou nulo quando não há como saber (semana sem data e registro importado). */
  readonly data: string | null;
  readonly prescricao: {
    readonly seriesQtd: number | null;
    readonly seriesTexto: string | null;
    readonly repsMin: number | null;
    readonly repsMax: number | null;
    readonly repsTexto: string | null;
    readonly cargaKg: number | null;
    readonly cargaTexto: string | null;
    readonly rpeMin: number | null;
    readonly rpeMax: number | null;
  };
  /** Só as séries com algo registrado (carga ou reps), em ordem. */
  readonly series: readonly SerieRealizada[];
  readonly naoFeito: boolean;
}

export interface DadosEvolucao {
  readonly registros: readonly RegistroExercicio[];
  readonly marcas: readonly MarcaE1rm[];
}

/** E1RM que o treinador informa "de cabeça" no painel. */
export interface NovaMarcaManual {
  readonly levantamento: Levantamento;
  readonly e1rmKg: number;
  /** 'AAAA-MM-DD' */
  readonly data: string;
  readonly observacao: string | null;
}
