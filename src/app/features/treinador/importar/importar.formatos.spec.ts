import { ExercicioLido } from '@features/planilha/planilha.types';
import { RelatorioSemana } from '../data/importacao.types';
import {
  resumoSemana,
  rotuloCiclo,
  textoCarga,
  textoRpe,
  textoSeriesFeitas,
  textoSeriesReps,
} from './importar.formatos';

function ex(p: Partial<ExercicioLido> = {}): ExercicioLido {
  return {
    posicao: 1,
    linha: 18,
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
    videoUrl: null,
    intervaloTexto: null,
    series: [],
    ...p,
  };
}

function rel(p: Partial<RelatorioSemana> = {}): RelatorioSemana {
  return {
    numero: 1,
    aba: 'Planilha 1',
    semanaId: 's',
    acao: 'criada',
    publicada: false,
    publicadaAgora: false,
    exerciciosCriados: 0,
    exerciciosAlterados: 0,
    exerciciosIguais: 0,
    exerciciosRemovidos: 0,
    seriesImportadas: 0,
    seriesAtualizadas: 0,
    seriesMantidasPortal: 0,
    feedbacksImportados: 0,
    feedbacksMantidosPortal: 0,
    ...p,
  };
}

describe('formatos da prévia', () => {
  it('séries × reps', () => {
    expect(textoSeriesReps(ex())).toBe('3 × 5');
    expect(textoSeriesReps(ex({ repsMin: 6, repsMax: 10, repsTexto: '6 a 10' }))).toBe(
      '3 × 6 a 10',
    );
    expect(textoSeriesReps(ex({ seriesQtd: 4, seriesTexto: '4x8', repsMin: 8, repsMax: 8 }))).toBe(
      '4x8',
    );
    expect(
      textoSeriesReps(
        ex({ seriesQtd: null, seriesTexto: '3 idas e 2 voltas', repsMin: null, repsMax: null }),
      ),
    ).toBe('3 idas e 2 voltas');
    expect(
      textoSeriesReps(
        ex({ seriesQtd: null, seriesTexto: '2 voltas', repsTexto: '15seg', repsMin: null }),
      ),
    ).toBe('2 voltas × 15seg');
    expect(textoSeriesReps(ex({ repsMin: null, repsMax: null }))).toBe('3');
    expect(textoSeriesReps(ex({ seriesQtd: null, repsMin: 8, repsMax: 10 }))).toBe('8 a 10');
    expect(textoSeriesReps(ex({ seriesQtd: null, repsMin: null }))).toBe('—');
  });

  it('carga, RPE e séries feitas', () => {
    expect(textoCarga(ex({ cargaKg: 157.5 }))).toBe('157,5 kg');
    expect(textoCarga(ex({ cargaKg: 80, cargaTexto: '80kg' }))).toBe('80kg');
    expect(textoCarga(ex({ cargaKg: null }))).toBe('—');
    expect(textoRpe(ex({ rpeMin: 6, rpeMax: 7 }))).toBe('6-7');
    expect(textoRpe(ex({ rpeMin: 7.5, rpeMax: 7.5 }))).toBe('7,5');
    expect(textoRpe(ex({ rpeMin: null, rpeMax: null }))).toBe('—');
    expect(textoSeriesFeitas([])).toBe('—');
    expect(
      textoSeriesFeitas([
        { numero: 1, cargaKg: 140, cargaTexto: null, reps: 7 },
        { numero: 2, cargaKg: null, cargaTexto: 'PC', reps: null },
        { numero: 3, cargaKg: null, cargaTexto: null, reps: 8 },
      ]),
    ).toBe('140×7, PC×?, ?×8');
  });

  it('rótulo do ciclo', () => {
    expect(
      rotuloCiclo({
        id: 'c',
        nome: 'Base',
        dataInicio: null,
        qtdSemanas: 1,
        criadoEm: '2026-11-01T12:00:00Z',
      }),
    ).toBe('Base · 1 semana');
    expect(
      rotuloCiclo({ id: 'c', nome: null, dataInicio: '2026-11-23', qtdSemanas: 2, criadoEm: 'x' }),
    ).toBe('Ciclo de 23/11/2026 · 2 semanas');
    expect(
      rotuloCiclo({
        id: 'c',
        nome: null,
        dataInicio: null,
        qtdSemanas: 0,
        criadoEm: '2026-11-01T12:00:00Z',
      }),
    ).toBe('Ciclo criado em 01/11/2026 · 0 semanas');
  });

  it('resumo da semana', () => {
    expect(
      resumoSemana(rel({ exerciciosCriados: 1, seriesImportadas: 2, feedbacksImportados: 1 })),
    ).toBe('1 exercício novo, 2 séries do histórico, 1 feedback');
    expect(
      resumoSemana(
        rel({
          acao: 'atualizada',
          exerciciosAlterados: 2,
          exerciciosRemovidos: 1,
          exerciciosIguais: 3,
          seriesAtualizadas: 1,
          seriesMantidasPortal: 2,
        }),
      ),
    ).toBe(
      '2 alterados, 1 removido, 3 sem mudança, 1 série do histórico, 2 séries mantidas do portal',
    );
    expect(resumoSemana(rel({ acao: 'atualizada' }))).toBe('Nada muda');
  });
});
