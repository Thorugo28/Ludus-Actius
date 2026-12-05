import { ExercicioPrescrito } from '@shared/types/treino';
import {
  camposDaPrescricao,
  interpretarCampos,
  textoCarga,
  textoRpe,
  textoSerieFeita,
  textoSeriesReps,
} from './prescricao';

const base: ExercicioPrescrito = {
  id: 'e',
  posicao: 1,
  nome: 'Agachamento',
  seriesQtd: 5,
  seriesTexto: null,
  repsMin: 3,
  repsMax: 3,
  repsTexto: null,
  cargaKg: 150,
  cargaTexto: null,
  rpeMin: 7,
  rpeMax: 7,
  equipamento: 'Cinto',
  intervaloTexto: '3 min',
};

describe('prescrição no painel', () => {
  it('textos', () => {
    expect(textoSeriesReps(base)).toBe('5 × 3');
    expect(textoSeriesReps({ ...base, seriesTexto: '4x8', seriesQtd: 4 })).toBe('4x8');
    expect(
      textoSeriesReps({ ...base, seriesTexto: '3 idas', seriesQtd: null, repsMin: 8, repsMax: 8 }),
    ).toBe('3 idas × 8');
    expect(textoSeriesReps({ ...base, seriesQtd: null, repsTexto: '40seg' })).toBe('40seg');
    expect(textoSeriesReps({ ...base, repsMin: null, repsMax: null })).toBe('5');
    expect(textoSeriesReps({ ...base, seriesQtd: null, repsMin: null, repsMax: null })).toBe('—');
    expect(textoCarga(base)).toBe('150 kg');
    expect(textoCarga({ cargaKg: 80, cargaTexto: '80kg' })).toBe('80kg');
    expect(textoCarga({ cargaKg: null, cargaTexto: null })).toBeNull();
    expect(textoRpe({ rpeMin: 6, rpeMax: 7 })).toBe('6–7');
    expect(
      textoSerieFeita({ numero: 1, cargaKg: 92.5, cargaTexto: null, reps: 8, feita: true }),
    ).toBe('92,5×8');
    expect(
      textoSerieFeita({ numero: 1, cargaKg: null, cargaTexto: null, reps: null, feita: false }),
    ).toBe('?×?');
  });

  it('campos do formulário como na planilha', () => {
    expect(camposDaPrescricao(base)).toEqual({
      nome: 'Agachamento',
      series: '5',
      reps: '3',
      carga: '150',
      rpe: '7',
      equipamento: 'Cinto',
      intervalo: '3 min',
    });
    expect(
      camposDaPrescricao({
        ...base,
        seriesTexto: '4x8',
        repsMin: 8,
        repsMax: 8,
        cargaKg: null,
        cargaTexto: 'PC',
        rpeMin: 6.5,
        rpeMax: 7,
        equipamento: null,
        intervaloTexto: null,
      }),
    ).toMatchObject({ series: '4x8', reps: '', carga: 'PC', rpe: '6,5-7', equipamento: '' });
    expect(camposDaPrescricao({ ...base, repsMin: 6, repsMax: 10, rpeMin: null })).toMatchObject({
      reps: '6 a 10',
      rpe: '',
    });
  });

  it('interpreta os campos com as regras da importação', () => {
    const r = interpretarCampos({
      nome: ' Supino ',
      series: '4x8',
      reps: '',
      carga: '80kg',
      rpe: '6-7',
      equipamento: '',
      intervalo: '2 min',
    });
    expect(r).toEqual({
      ok: true,
      ajuste: {
        nome: 'Supino',
        seriesQtd: 4,
        seriesTexto: '4x8',
        repsMin: 8,
        repsMax: 8,
        repsTexto: null,
        cargaKg: 80,
        cargaTexto: '80kg',
        rpeMin: 6,
        rpeMax: 7,
        equipamento: null,
        intervaloTexto: '2 min',
      },
    });
    const ida = camposDaPrescricao(base);
    const volta = interpretarCampos(ida);
    expect(volta.ok && volta.ajuste).toMatchObject({
      seriesQtd: 5,
      repsMin: 3,
      cargaKg: 150,
      rpeMin: 7,
    });
  });

  it('erros: nome vazio e RPE fora da escala', () => {
    const campos = camposDaPrescricao(base);
    expect(interpretarCampos({ ...campos, nome: ' ' })).toMatchObject({ ok: false, campo: 'nome' });
    expect(interpretarCampos({ ...campos, rpe: '12' })).toMatchObject({ ok: false, campo: 'rpe' });
    expect(interpretarCampos({ ...campos, rpe: 'alto' })).toMatchObject({
      ok: false,
      campo: 'rpe',
    });
  });
});
