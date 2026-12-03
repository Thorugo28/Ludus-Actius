import {
  AlteracaoExercicio,
  AlteracaoSerie,
  DiaDeTreino,
  DiaResumo,
  ExercicioDoDia,
  ExercicioPrescrito,
  SerieRealizada,
  StatusDia,
} from '@shared/types/treino';

/** Funções puras sobre o treino do dia (sem Angular), testadas isoladamente. */

export function serieVazia(numero: number): SerieRealizada {
  return { numero, cargaKg: null, cargaTexto: null, reps: null, feita: false };
}

export function serieTemRegistro(serie: SerieRealizada): boolean {
  return serie.feita || serie.cargaKg !== null || !!serie.cargaTexto || serie.reps !== null;
}

/** Quantas linhas de série mostrar: o que foi prescrito (mín. 1) ou o que já foi registrado. */
export function seriesParaExibir(exercicio: ExercicioDoDia): SerieRealizada[] {
  const registradas = new Map(exercicio.series.map((s) => [s.numero, s]));
  const maiorRegistrada = exercicio.series.reduce((m, s) => Math.max(m, s.numero), 0);
  const total = Math.max(exercicio.prescricao.seriesQtd ?? 1, maiorRegistrada, 1);
  return Array.from({ length: total }, (_, i) => registradas.get(i + 1) ?? serieVazia(i + 1));
}

/** Valores sugeridos ao marcar uma série vazia como feita: o que o treinador prescreveu. */
export function sugestaoDaSerie(p: ExercicioPrescrito): AlteracaoSerie {
  const reps = p.repsMin !== null && p.repsMin === p.repsMax && !p.repsTexto ? p.repsMin : null;
  return { cargaKg: p.cargaKg, cargaTexto: p.cargaKg === null ? p.cargaTexto : null, reps };
}

export function statusDoDia(dia: DiaDeTreino): StatusDia {
  if (dia.descanso) return 'descanso';
  if (dia.feedback?.enviadoEm) return 'concluido';
  const algumRegistro = dia.exercicios.some(
    (e) => e.naoFeito || e.series.some((s) => serieTemRegistro(s)),
  );
  return algumRegistro ? 'em-andamento' : 'pendente';
}

export function resumoDoDia(dia: DiaDeTreino): DiaResumo {
  return {
    id: dia.id,
    numero: dia.numero,
    descanso: dia.descanso,
    qtdExercicios: dia.exercicios.length,
    status: statusDoDia(dia),
  };
}

function alterarExercicioDoDia(
  dia: DiaDeTreino,
  exercicioId: string,
  fn: (e: ExercicioDoDia) => ExercicioDoDia,
): DiaDeTreino {
  return {
    ...dia,
    exercicios: dia.exercicios.map((e) => (e.prescricao.id === exercicioId ? fn(e) : e)),
  };
}

/** Aplica a alteração numa série (cria a série se ainda não existe). */
export function aplicarSerie(
  dia: DiaDeTreino,
  exercicioId: string,
  numero: number,
  alteracao: AlteracaoSerie,
): DiaDeTreino {
  return alterarExercicioDoDia(dia, exercicioId, (e) => {
    const existe = e.series.some((s) => s.numero === numero);
    const series = existe
      ? e.series.map((s) => (s.numero === numero ? { ...s, ...alteracao } : s))
      : [...e.series, { ...serieVazia(numero), ...alteracao }];
    return { ...e, series: [...series].sort((a, b) => a.numero - b.numero) };
  });
}

export function removerSerie(dia: DiaDeTreino, exercicioId: string, numero: number): DiaDeTreino {
  return alterarExercicioDoDia(dia, exercicioId, (e) => ({
    ...e,
    series: e.series.filter((s) => s.numero !== numero),
  }));
}

export function aplicarExercicio(
  dia: DiaDeTreino,
  exercicioId: string,
  alteracao: AlteracaoExercicio,
): DiaDeTreino {
  return alterarExercicioDoDia(dia, exercicioId, (e) => ({
    ...e,
    naoFeito: alteracao.naoFeito ?? e.naoFeito,
    prescricao:
      alteracao.intervaloTexto === undefined
        ? e.prescricao
        : { ...e.prescricao, intervaloTexto: alteracao.intervaloTexto },
  }));
}

export function encontrarSerie(
  dia: DiaDeTreino,
  exercicioId: string,
  numero: number,
): SerieRealizada | null {
  const ex = dia.exercicios.find((e) => e.prescricao.id === exercicioId);
  return ex?.series.find((s) => s.numero === numero) ?? null;
}
