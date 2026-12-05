/**
 * Modelos do front para o treino (espelham o modelo de dados da especificação,
 * em camelCase e com os campos já interpretados). Ficam em `shared` porque o
 * aluno e o painel do treinador usam os mesmos modelos.
 *
 * Todo campo que na planilha aceita texto livre tem o par valor interpretado +
 * texto original (`cargaKg` + `cargaTexto`). A tela mostra o texto quando o número é nulo.
 */

export type Levantamento = 'agachamento' | 'supino' | 'terra';

/** Prescrição do treinador: somente leitura para o aluno (exceto `intervaloTexto`). */
export interface ExercicioPrescrito {
  readonly id: string;
  readonly posicao: number;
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
  /** Opcional; treinador ou aluno podem preencher. */
  readonly intervaloTexto: string | null;
  /** Link de vídeo de referência (coluna Vídeo da planilha). Só o painel carrega. */
  readonly videoUrl?: string | null;
}

/** Série registrada pelo aluno. O aluno não registra RPE. */
export interface SerieRealizada {
  readonly numero: number;
  readonly cargaKg: number | null;
  readonly cargaTexto: string | null;
  readonly reps: number | null;
  readonly feita: boolean;
}

export interface ExercicioDoDia {
  readonly prescricao: ExercicioPrescrito;
  readonly series: readonly SerieRealizada[];
  readonly naoFeito: boolean;
}

export interface FeedbackSessao {
  readonly satisfacao: number | null; // 1–5
  readonly dificuldade: number | null; // 1–5
  readonly incomodo: boolean | null;
  readonly ritmoOk: boolean | null;
  readonly texto: string;
  readonly enviadoEm: string | null; // ISO
}

export interface DiaDeTreino {
  readonly id: string;
  readonly semanaId: string;
  /** Dia 1…N, sem dia da semana fixo. */
  readonly numero: number;
  readonly descanso: boolean;
  readonly comentarioTreinador: string | null;
  readonly exercicios: readonly ExercicioDoDia[];
  readonly feedback: FeedbackSessao | null;
}

export type StatusDia = 'descanso' | 'pendente' | 'em-andamento' | 'concluido';

export interface DiaResumo {
  readonly id: string;
  readonly numero: number;
  readonly descanso: boolean;
  readonly qtdExercicios: number;
  readonly status: StatusDia;
}

export interface SemanaAtual {
  readonly id: string;
  readonly numero: number;
  readonly totalSemanas: number | null;
  readonly periodo: string | null;
  readonly cicloNome: string | null;
  readonly objetivosCiclo: string | null;
  readonly dias: readonly DiaResumo[];
}

export interface Marca1rm {
  readonly levantamento: Levantamento;
  readonly cargaKg: number;
  readonly reps: number;
  /** E1RM usado nos cálculos (a fórmula final depende do treinador). */
  readonly e1rmKg: number;
}

export interface InformacoesAluno {
  readonly recomendacoes: readonly string[];
  readonly marcas: readonly Marca1rm[];
}

/** Alterações que o aluno pode fazer numa série. */
export type AlteracaoSerie = Partial<
  Pick<SerieRealizada, 'cargaKg' | 'cargaTexto' | 'reps' | 'feita'>
>;

/** Alterações que o aluno pode fazer num exercício. */
export interface AlteracaoExercicio {
  readonly naoFeito?: boolean;
  readonly intervaloTexto?: string | null;
}
