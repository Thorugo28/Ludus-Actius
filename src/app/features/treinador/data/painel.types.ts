import {
  DiaDeTreino,
  ExercicioPrescrito,
  FeedbackSessao,
  Levantamento,
} from '@shared/types/treino';

/** Modelos do painel do treinador (etapa 5). */

/** pendente = convidado, mas ainda não entrou com o Google. */
export type SituacaoAluno = 'ativo' | 'pendente' | 'desativado';

export interface AlunoPainel {
  readonly id: string;
  readonly nome: string;
  readonly email: string;
  readonly categoria: string | null;
  readonly pesoCorporal: number | null;
  readonly observacoes: string | null;
  readonly ativo: boolean;
  /** Já entrou com o Google pelo menos uma vez. */
  readonly vinculado: boolean;
  readonly desativadoEm: string | null;
  readonly criadoEm: string;
  /** Último registro de série feito no portal (ISO). */
  readonly ultimoTreino: string | null;
  /** Semanas publicadas há mais de 7 dias, seguidas, sem nenhum feedback. */
  readonly semanasSemFeedback: number;
  /** Último feedback com incômodo = Sim nos últimos 14 dias (ISO). */
  readonly ultimoIncomodo: string | null;
  readonly ultimaSemana: { readonly id: string; readonly numero: number } | null;
}

export function situacaoDo(a: Pick<AlunoPainel, 'ativo' | 'vinculado'>): SituacaoAluno {
  if (!a.ativo) return 'desativado';
  return a.vinculado ? 'ativo' : 'pendente';
}

/** Campos que o treinador edita (cadastro e "Editar dados"). */
export interface DadosAluno {
  readonly nome: string;
  readonly email: string;
  readonly categoria: string | null;
  readonly pesoCorporal: number | null;
  readonly observacoes: string | null;
}

export interface SemanaResumo {
  readonly id: string;
  readonly cicloId: string | null;
  readonly numero: number;
  readonly rotuloAba: string | null;
  readonly periodo: string | null;
  readonly dataInicio: string | null;
  /** nula = rascunho (o aluno não vê). */
  readonly publicadaEm: string | null;
  readonly diasDeTreino: number;
  /** Dias com alguma série registrada ou feedback. */
  readonly diasComRegistro: number;
  readonly feedbacks: number;
  readonly incomodo: boolean;
}

export interface CicloComSemanas {
  /** null = semanas sem ciclo. */
  readonly id: string | null;
  readonly nome: string | null;
  readonly objetivos: string | null;
  readonly dataInicio: string | null;
  readonly criadoEm: string | null;
  /** Da mais nova para a mais antiga. */
  readonly semanas: readonly SemanaResumo[];
}

export interface MarcaAtual {
  readonly levantamento: Levantamento;
  readonly cargaKg: number;
  readonly reps: number;
  readonly e1rmKg: number | null;
  /** 'AAAA-MM-DD' */
  readonly data: string;
}

export interface FeedbackRecente {
  readonly semanaId: string;
  readonly semanaNumero: number;
  readonly diaNumero: number;
  readonly feedback: FeedbackSessao;
}

export interface SemanaDetalhe {
  readonly id: string;
  readonly alunoId: string;
  readonly alunoNome: string;
  readonly alunoAtivo: boolean;
  readonly numero: number;
  readonly rotuloAba: string | null;
  readonly periodo: string | null;
  readonly dataInicio: string | null;
  readonly publicadaEm: string | null;
  readonly ciclo: {
    readonly id: string;
    readonly nome: string | null;
    readonly objetivos: string | null;
  } | null;
  /** Dia 1…N, em ordem. */
  readonly dias: readonly DiaDeTreino[];
}

/** "Ajustes pequenos na prescrição" (especificação, Semana do aluno). */
export type AjustePrescricao = Partial<
  Pick<
    ExercicioPrescrito,
    | 'nome'
    | 'seriesQtd'
    | 'seriesTexto'
    | 'repsMin'
    | 'repsMax'
    | 'repsTexto'
    | 'cargaKg'
    | 'cargaTexto'
    | 'rpeMin'
    | 'rpeMax'
    | 'equipamento'
    | 'intervaloTexto'
  >
>;
