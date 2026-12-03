import {
  DiaDeTreino,
  DiaResumo,
  ExercicioDoDia,
  ExercicioPrescrito,
  FeedbackSessao,
  SemanaAtual,
  SerieRealizada,
} from '@shared/types/treino';

/** Fábricas de dados de treino para testes (02-convencoes §8). Nenhum dado real. */

export function makeExercicioPrescrito(p: Partial<ExercicioPrescrito> = {}): ExercicioPrescrito {
  return {
    id: 'ex-1',
    posicao: 1,
    nome: 'Agachamento',
    seriesQtd: 3,
    seriesTexto: null,
    repsMin: 5,
    repsMax: 5,
    repsTexto: null,
    cargaKg: 100,
    cargaTexto: null,
    rpeMin: 7,
    rpeMax: 7,
    equipamento: null,
    intervaloTexto: null,
    ...p,
  };
}

export function makeSerie(p: Partial<SerieRealizada> = {}): SerieRealizada {
  return { numero: 1, cargaKg: null, cargaTexto: null, reps: null, feita: false, ...p };
}

export function makeExercicioDoDia(
  prescricao: Partial<ExercicioPrescrito> = {},
  p: Partial<Omit<ExercicioDoDia, 'prescricao'>> = {},
): ExercicioDoDia {
  return { prescricao: makeExercicioPrescrito(prescricao), series: [], naoFeito: false, ...p };
}

export function makeFeedback(p: Partial<FeedbackSessao> = {}): FeedbackSessao {
  return {
    satisfacao: 4,
    dificuldade: 3,
    incomodo: false,
    ritmoOk: true,
    texto: 'Treino bom.',
    enviadoEm: '2026-12-01T22:40:00.000Z',
    ...p,
  };
}

export function makeDia(p: Partial<DiaDeTreino> = {}): DiaDeTreino {
  return {
    id: 'dia-1',
    semanaId: 'semana-1',
    numero: 1,
    descanso: false,
    comentarioTreinador: null,
    exercicios: [makeExercicioDoDia()],
    feedback: null,
    ...p,
  };
}

export function makeDiaResumo(p: Partial<DiaResumo> = {}): DiaResumo {
  return { id: 'dia-1', numero: 1, descanso: false, qtdExercicios: 3, status: 'pendente', ...p };
}

export function makeSemanaAtual(p: Partial<SemanaAtual> = {}): SemanaAtual {
  return {
    id: 'semana-1',
    numero: 1,
    totalSemanas: 4,
    periodo: '01/12 a 07/12',
    cicloNome: 'Ciclo de teste',
    objetivosCiclo: 'Objetivo de teste.',
    dias: [
      makeDiaResumo({ id: 'dia-1', numero: 1, status: 'concluido' }),
      makeDiaResumo({ id: 'dia-2', numero: 2 }),
      makeDiaResumo({
        id: 'dia-3',
        numero: 3,
        descanso: true,
        qtdExercicios: 0,
        status: 'descanso',
      }),
    ],
    ...p,
  };
}
