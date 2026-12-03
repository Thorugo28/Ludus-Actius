import {
  makeDia,
  makeExercicioDoDia,
  makeFeedback,
  makeSerie,
} from '@testing/factories/treino.factories';
import {
  aplicarExercicio,
  aplicarSerie,
  encontrarSerie,
  removerSerie,
  resumoDoDia,
  seriesParaExibir,
  statusDoDia,
  sugestaoDaSerie,
} from './treino.utils';

describe('treino.utils', () => {
  describe('seriesParaExibir', () => {
    it('mostra as séries prescritas, mesmo sem registro', () => {
      const series = seriesParaExibir(makeExercicioDoDia({ seriesQtd: 5 }));
      expect(series.map((s) => s.numero)).toEqual([1, 2, 3, 4, 5]);
      expect(series.every((s) => !s.feita && s.reps === null)).toBe(true);
    });

    it('mostra pelo menos uma série quando não há quantidade (ex.: "Cardio")', () => {
      expect(seriesParaExibir(makeExercicioDoDia({ seriesQtd: null }))).toHaveLength(1);
    });

    it('inclui séries extras registradas além da prescrição', () => {
      const ex = makeExercicioDoDia(
        { seriesQtd: 2 },
        { series: [makeSerie({ numero: 1, reps: 5 }), makeSerie({ numero: 4, reps: 3 })] },
      );
      const series = seriesParaExibir(ex);
      expect(series).toHaveLength(4);
      expect(series[0].reps).toBe(5);
      expect(series[3].reps).toBe(3);
    });
  });

  describe('sugestaoDaSerie', () => {
    it('sugere carga e reps prescritas', () => {
      expect(
        sugestaoDaSerie(makeExercicioDoDia({ cargaKg: 150, repsMin: 3, repsMax: 3 }).prescricao),
      ).toEqual({
        cargaKg: 150,
        cargaTexto: null,
        reps: 3,
      });
    });

    it('não sugere reps em faixa e mantém carga em texto', () => {
      const p = makeExercicioDoDia({
        cargaKg: null,
        cargaTexto: 'PC',
        repsMin: 6,
        repsMax: 10,
      }).prescricao;
      expect(sugestaoDaSerie(p)).toEqual({ cargaKg: null, cargaTexto: 'PC', reps: null });
    });
  });

  describe('statusDoDia', () => {
    it('descanso, concluído, em andamento e pendente', () => {
      expect(statusDoDia(makeDia({ descanso: true, exercicios: [] }))).toBe('descanso');
      expect(statusDoDia(makeDia({ feedback: makeFeedback() }))).toBe('concluido');
      expect(
        statusDoDia(
          makeDia({
            exercicios: [makeExercicioDoDia({}, { series: [makeSerie({ feita: true })] })],
          }),
        ),
      ).toBe('em-andamento');
      expect(
        statusDoDia(makeDia({ exercicios: [makeExercicioDoDia({}, { naoFeito: true })] })),
      ).toBe('em-andamento');
      expect(statusDoDia(makeDia())).toBe('pendente');
    });

    it('feedback sem data de envio não conta como concluído', () => {
      expect(statusDoDia(makeDia({ feedback: makeFeedback({ enviadoEm: null }) }))).toBe(
        'pendente',
      );
    });
  });

  it('resumoDoDia conta os exercícios', () => {
    expect(resumoDoDia(makeDia())).toEqual({
      id: 'dia-1',
      numero: 1,
      descanso: false,
      qtdExercicios: 1,
      status: 'pendente',
    });
  });

  it('aplicarSerie cria, atualiza e ordena séries sem mutar o original', () => {
    const dia = makeDia();
    const d1 = aplicarSerie(dia, 'ex-1', 2, { reps: 5 });
    const d2 = aplicarSerie(d1, 'ex-1', 1, { cargaKg: 100 });
    const d3 = aplicarSerie(d2, 'ex-1', 2, { feita: true });
    expect(dia.exercicios[0].series).toHaveLength(0);
    expect(d3.exercicios[0].series.map((s) => s.numero)).toEqual([1, 2]);
    expect(encontrarSerie(d3, 'ex-1', 2)).toEqual(makeSerie({ numero: 2, reps: 5, feita: true }));
    expect(encontrarSerie(d3, 'ex-x', 1)).toBeNull();
  });

  it('removerSerie tira a série', () => {
    const dia = aplicarSerie(makeDia(), 'ex-1', 4, {});
    expect(removerSerie(dia, 'ex-1', 4).exercicios[0].series).toHaveLength(0);
  });

  it('aplicarExercicio marca não feito e muda o intervalo', () => {
    const d1 = aplicarExercicio(makeDia(), 'ex-1', { naoFeito: true });
    expect(d1.exercicios[0].naoFeito).toBe(true);
    expect(d1.exercicios[0].prescricao.intervaloTexto).toBeNull();
    const d2 = aplicarExercicio(d1, 'ex-1', { intervaloTexto: '2 min' });
    expect(d2.exercicios[0].naoFeito).toBe(true);
    expect(d2.exercicios[0].prescricao.intervaloTexto).toBe('2 min');
    expect(aplicarExercicio(d2, 'outro', { naoFeito: false })).toEqual(d2);
  });
});
