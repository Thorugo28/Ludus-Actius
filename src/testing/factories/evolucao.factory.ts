import { GrupoExercicio, MarcaE1rm, RegistroExercicio } from '@shared/evolucao/evolucao.types';

/** Fábricas de dados do histórico/evolução para testes. */

export const grupoAgachamentoFx: GrupoExercicio = {
  chave: 'cat:agach',
  nome: 'Agachamento',
  levantamentoBase: 'agachamento',
};

let seq = 0;

export function registroFx(
  over: Partial<RegistroExercicio> & { cargas?: [number | null, number | null][] } = {},
): RegistroExercicio {
  const { cargas = [[100, 5]], ...resto } = over;
  return {
    exercicioId: `ex-${++seq}`,
    grupo: grupoAgachamentoFx,
    nomeOriginal: 'Agachamento',
    semanaId: 'sem-1',
    semanaNumero: 1,
    cicloNome: null,
    diaNumero: 1,
    posicao: 1,
    data: '2026-11-02',
    prescricao: {
      seriesQtd: cargas.length,
      seriesTexto: null,
      repsMin: 5,
      repsMax: 5,
      repsTexto: null,
      cargaKg: null,
      cargaTexto: null,
      rpeMin: 8,
      rpeMax: 8,
    },
    series: cargas.map(([cargaKg, reps], i) => ({
      numero: i + 1,
      cargaKg,
      cargaTexto: null,
      reps,
      feita: true,
    })),
    naoFeito: false,
    ...resto,
  };
}

export function marcaFx(over: Partial<MarcaE1rm> = {}): MarcaE1rm {
  return {
    id: `m-${++seq}`,
    levantamento: 'agachamento',
    e1rmKg: 180,
    cargaKg: 180,
    reps: 1,
    data: '2026-11-01',
    origem: 'cabecalho',
    observacao: null,
    semanaNumero: 1,
    ...over,
  };
}
