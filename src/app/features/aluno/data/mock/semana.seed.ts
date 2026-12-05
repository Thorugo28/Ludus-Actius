import {
  DiaDeTreino,
  ExercicioPrescrito,
  InformacoesAluno,
  SemanaAtual,
} from '@shared/types/treino';

/**
 * Dados falsos do modo demonstração (nenhum dado real de aluno). Cobrem os casos da planilha v2:
 * só RPE, RPE + peso, só peso, "PC", "ktb amarelo", faixa "6 a 10", tempo "15seg",
 * exercício só com nome ("Cardio"), dia de descanso e 8 séries.
 * A mesma semana existe em SQL para o Supabase: supabase/dev/semana-de-exemplo.sql.
 */

type Prescricao = Partial<ExercicioPrescrito> & Pick<ExercicioPrescrito, 'id' | 'nome'>;

function ex(posicao: number, p: Prescricao): ExercicioPrescrito {
  return {
    posicao,
    seriesQtd: null,
    seriesTexto: null,
    repsMin: null,
    repsMax: null,
    repsTexto: null,
    cargaKg: null,
    cargaTexto: null,
    rpeMin: null,
    rpeMax: null,
    equipamento: null,
    intervaloTexto: null,
    ...p,
  };
}

export const SEMANA_ID = 'semana-3';

export const SEMANA_SEED: Omit<SemanaAtual, 'dias'> = {
  id: SEMANA_ID,
  numero: 3,
  totalSemanas: 5,
  periodo: '01/12 a 07/12',
  cicloNome: 'Base de força · bloco 2',
  objetivosCiclo:
    'Subir o E1RM do agachamento e consolidar a técnica do supino com pausa até a competição de março.',
};

export const DIAS_SEED: readonly DiaDeTreino[] = [
  {
    id: 'dia-1',
    semanaId: SEMANA_ID,
    numero: 1,
    descanso: false,
    comentarioTreinador: 'Desce controlado no agachamento, pausa curta no buraco.',
    exercicios: [
      {
        // RPE + peso
        prescricao: ex(1, {
          id: 'dia-1-ex-1',
          nome: 'Agachamento',
          seriesQtd: 5,
          repsMin: 3,
          repsMax: 3,
          cargaKg: 150,
          rpeMin: 7,
          rpeMax: 7,
          equipamento: 'Cinto',
          intervaloTexto: '3 min',
        }),
        series: [1, 2, 3, 4, 5].map((numero) => ({
          numero,
          cargaKg: 150,
          cargaTexto: null,
          reps: 3,
          feita: true,
        })),
        naoFeito: false,
      },
      {
        // Só RPE, faixa de repetições
        prescricao: ex(2, {
          id: 'dia-1-ex-2',
          nome: 'Supino Comp TNG',
          seriesQtd: 4,
          repsMin: 6,
          repsMax: 10,
          repsTexto: '6 a 10',
          rpeMin: 6,
          rpeMax: 7,
        }),
        series: [
          { numero: 1, cargaKg: 90, cargaTexto: null, reps: 10, feita: true },
          { numero: 2, cargaKg: 92.5, cargaTexto: null, reps: 8, feita: true },
          { numero: 3, cargaKg: 92.5, cargaTexto: null, reps: 8, feita: true },
          { numero: 4, cargaKg: 92.5, cargaTexto: null, reps: 7, feita: true },
        ],
        naoFeito: false,
      },
      {
        // Só peso
        prescricao: ex(3, {
          id: 'dia-1-ex-3',
          nome: 'Remada curvada',
          seriesQtd: 4,
          repsMin: 10,
          repsMax: 10,
          cargaKg: 70,
        }),
        series: [1, 2, 3, 4].map((numero) => ({
          numero,
          cargaKg: 70,
          cargaTexto: null,
          reps: 10,
          feita: true,
        })),
        naoFeito: false,
      },
    ],
    feedback: {
      satisfacao: 4,
      dificuldade: 3,
      incomodo: false,
      ritmoOk: true,
      texto: 'Agachamento saiu leve, última série do supino pesou.',
      enviadoEm: '2026-12-01T19:40:00-03:00',
    },
  },
  {
    id: 'dia-2',
    semanaId: SEMANA_ID,
    numero: 2,
    descanso: false,
    comentarioTreinador: 'Foco em empurrar o chão no terra; sem puxar com as costas.',
    exercicios: [
      {
        prescricao: ex(1, {
          id: 'dia-2-ex-1',
          nome: 'Levantamento terra',
          seriesQtd: 5,
          repsMin: 2,
          repsMax: 2,
          cargaKg: 180,
          rpeMin: 7,
          rpeMax: 7,
          equipamento: 'Cinto',
          intervaloTexto: '3 a 4 min',
        }),
        series: [
          { numero: 1, cargaKg: 180, cargaTexto: null, reps: 2, feita: true },
          { numero: 2, cargaKg: 180, cargaTexto: null, reps: 2, feita: true },
        ],
        naoFeito: false,
      },
      {
        // "4x8" na coluna Séries
        prescricao: ex(2, {
          id: 'dia-2-ex-2',
          nome: 'Supino inclinado com halteres',
          seriesQtd: 4,
          seriesTexto: '4x8',
          repsMin: 8,
          repsMax: 8,
          cargaKg: 30,
          rpeMin: 8,
          rpeMax: 8,
        }),
        series: [],
        naoFeito: false,
      },
      {
        // Peso corporal e tempo
        prescricao: ex(3, {
          id: 'dia-2-ex-3',
          nome: 'Prancha',
          seriesQtd: 3,
          repsTexto: '40seg',
          cargaTexto: 'PC',
          intervaloTexto: '60 s',
        }),
        series: [],
        naoFeito: false,
      },
      {
        // Só o nome
        prescricao: ex(4, { id: 'dia-2-ex-4', nome: 'Cardio' }),
        series: [],
        naoFeito: false,
      },
    ],
    feedback: null,
  },
  {
    id: 'dia-3',
    semanaId: SEMANA_ID,
    numero: 3,
    descanso: false,
    comentarioTreinador: null,
    exercicios: [
      {
        // 8 séries, só RPE
        prescricao: ex(1, {
          id: 'dia-3-ex-1',
          nome: 'Agachamento pausado',
          seriesQtd: 8,
          repsMin: 2,
          repsMax: 2,
          rpeMin: 7,
          rpeMax: 8,
          equipamento: 'Cinto',
        }),
        series: [],
        naoFeito: false,
      },
      {
        prescricao: ex(2, {
          id: 'dia-3-ex-2',
          nome: 'Supino reto',
          seriesQtd: 5,
          repsMin: 3,
          repsMax: 3,
          cargaKg: 105,
          rpeMin: 8,
          rpeMax: 8,
        }),
        series: [],
        naoFeito: false,
      },
      {
        // Kettlebell por cor
        prescricao: ex(3, {
          id: 'dia-3-ex-3',
          nome: 'Swing com kettlebell',
          seriesQtd: 3,
          repsMin: 15,
          repsMax: 15,
          cargaTexto: 'ktb amarelo',
        }),
        series: [],
        naoFeito: false,
      },
    ],
    feedback: null,
  },
  {
    id: 'dia-4',
    semanaId: SEMANA_ID,
    numero: 4,
    descanso: false,
    comentarioTreinador: null,
    exercicios: [
      {
        prescricao: ex(1, {
          id: 'dia-4-ex-1',
          nome: 'Terra romeno',
          seriesQtd: 3,
          repsMin: 8,
          repsMax: 8,
          cargaKg: 120,
          rpeMin: 7,
          rpeMax: 7,
          equipamento: 'Straps',
        }),
        series: [],
        naoFeito: false,
      },
      {
        prescricao: ex(2, {
          id: 'dia-4-ex-2',
          nome: 'Desenvolvimento',
          seriesQtd: 4,
          repsMin: 6,
          repsMax: 10,
          repsTexto: '6 a 10',
          rpeMin: 7,
          rpeMax: 8,
        }),
        series: [],
        naoFeito: false,
      },
      {
        prescricao: ex(3, {
          id: 'dia-4-ex-3',
          nome: 'Elevação pélvica',
          seriesQtd: 3,
          seriesTexto: '3x12',
          repsMin: 12,
          repsMax: 12,
          cargaKg: 80,
        }),
        series: [],
        naoFeito: false,
      },
    ],
    feedback: null,
  },
  {
    id: 'dia-5',
    semanaId: SEMANA_ID,
    numero: 5,
    descanso: true,
    comentarioTreinador: null,
    exercicios: [],
    feedback: null,
  },
];

export const INFORMACOES_SEED: InformacoesAluno = {
  // Texto de exemplo: o oficial vem da aba "Informações Relevantes" da planilha.
  recomendacoes: [
    'Respeite o peso ou o RPE proposto. Se o peso parecer pesado demais para o RPE do dia, ajuste a carga e anote.',
    'Faça o aquecimento antes do primeiro exercício principal.',
    'Registre peso e repetições de cada série logo depois de fazer.',
    'Se sentir dor ou incômodo, pare o exercício e conte no feedback do dia.',
    'Responda o feedback no fim de cada treino: ele orienta a semana seguinte.',
  ],
  marcas: [
    { levantamento: 'agachamento', cargaKg: 190, reps: 1, e1rmKg: 190 },
    { levantamento: 'supino', cargaKg: 125, reps: 1, e1rmKg: 125 },
    { levantamento: 'terra', cargaKg: 220, reps: 1, e1rmKg: 220 },
  ],
};
