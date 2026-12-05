import {
  lerCarga,
  lerData,
  lerE1rm,
  lerNota,
  lerReps,
  lerRepsFeitas,
  lerRpe,
  lerSeries,
  lerSimNao,
  numeroBr,
} from './interpretadores';

describe('interpretadores da planilha v2', () => {
  it('numeroBr aceita vírgula e ponto', () => {
    expect(numeroBr('157,5')).toBe(157.5);
    expect(numeroBr(' 122.5 ')).toBe(122.5);
    expect(numeroBr('12a')).toBeNull();
  });

  describe('lerCarga', () => {
    it.each([
      [165, { kg: 165, texto: null }],
      [122.456, { kg: 122.46, texto: null }],
      ['122.5', { kg: 122.5, texto: null }],
      ['80kg', { kg: 80, texto: '80kg' }],
      ['157,5 kg', { kg: 157.5, texto: '157,5 kg' }],
      ['PC', { kg: null, texto: 'PC' }],
      ['ktb amarelo', { kg: null, texto: 'ktb amarelo' }],
      ['50/50/75', { kg: null, texto: '50/50/75' }],
      ['bola de 6kg', { kg: null, texto: 'bola de 6kg' }],
      ['  ', { kg: null, texto: null }],
      [undefined, { kg: null, texto: null }],
    ])('%j → %j', (v, esperado) => {
      expect(lerCarga(v)).toEqual(esperado);
    });

    it('data vira texto', () => {
      expect(lerCarga({ data: '2026-07-06' })).toEqual({ kg: null, texto: '2026-07-06' });
    });
  });

  describe('lerReps', () => {
    it('número, texto numérico e faixa', () => {
      expect(lerReps(8)).toEqual({ min: 8, max: 8, texto: null });
      expect(lerReps('10')).toEqual({ min: 10, max: 10, texto: null });
      expect(lerReps('6 a 10')).toEqual({ min: 6, max: 10, texto: '6 a 10' });
      expect(lerReps('10-8')).toEqual({ min: 8, max: 10, texto: '10-8' });
    });

    it('tempo e outros textos ficam só como texto', () => {
      expect(lerReps('15seg')).toEqual({ min: null, max: null, texto: '15seg' });
      expect(lerReps(7.5)).toEqual({ min: null, max: null, texto: '7.5' });
      expect(lerReps('')).toEqual({ min: null, max: null, texto: null });
      expect(lerReps(undefined)).toEqual({ min: null, max: null, texto: null });
    });

    it('faixa que virou data volta a ser faixa, com aviso', () => {
      const r = lerReps({ data: '2026-10-06' });
      expect(r).toMatchObject({ min: 6, max: 10, texto: '6 a 10' });
      expect(r.aviso).toContain('viraram data');
    });
  });

  describe('lerSeries', () => {
    it('número simples', () => {
      expect(lerSeries(3)).toEqual({ qtd: 3, texto: null, reps: null });
      expect(lerSeries('4')).toEqual({ qtd: 4, texto: null, reps: null });
      expect(lerSeries(2.5)).toEqual({ qtd: null, texto: '2.5', reps: null });
    });

    it('"4x8" traz séries e repetições', () => {
      expect(lerSeries('4x8')).toEqual({
        qtd: 4,
        texto: '4x8',
        reps: { min: 8, max: 8, texto: null },
      });
      expect(lerSeries('3 X 8 a 10')).toEqual({
        qtd: 3,
        texto: '3 X 8 a 10',
        reps: { min: 8, max: 10, texto: null },
      });
    });

    it('texto livre fica como texto', () => {
      expect(lerSeries('3 idas e 2 voltas')).toEqual({
        qtd: null,
        texto: '3 idas e 2 voltas',
        reps: null,
      });
      expect(lerSeries(' ')).toEqual({ qtd: null, texto: null, reps: null });
      expect(lerSeries(undefined)).toEqual({ qtd: null, texto: null, reps: null });
    });
  });

  describe('lerRpe', () => {
    it('número e faixas em texto', () => {
      expect(lerRpe(7)).toEqual({ min: 7, max: 7 });
      expect(lerRpe('7,5')).toEqual({ min: 7.5, max: 7.5 });
      expect(lerRpe('6-7')).toEqual({ min: 6, max: 7 });
      expect(lerRpe('8 a 7')).toEqual({ min: 7, max: 8 });
      expect(lerRpe(undefined)).toEqual({ min: null, max: null });
      expect(lerRpe(' ')).toEqual({ min: null, max: null });
    });

    it('faixa que o Sheets virou data (06/07) volta a ser 6-7', () => {
      const r = lerRpe({ data: '2026-07-06' });
      expect(r).toMatchObject({ min: 6, max: 7 });
      expect(r.aviso).toContain('06/07');
      expect(lerRpe({ data: '2026-08-07' })).toMatchObject({ min: 7, max: 8 });
    });

    it('data que não é faixa de RPE é ignorada com aviso', () => {
      expect(lerRpe({ data: '2026-11-23' })).toMatchObject({ min: null, max: null });
      expect(lerRpe({ data: '2026-11-23' }).aviso).toContain('não reconhecido');
    });

    it('fora da escala ou texto estranho', () => {
      expect(lerRpe(12).aviso).toContain('fora da escala');
      expect(lerRpe('forte')).toMatchObject({ min: null, max: null });
      expect(lerRpe('11-12').aviso).toContain('não reconhecido');
    });
  });

  it('lerRepsFeitas', () => {
    expect(lerRepsFeitas(8)).toEqual({ reps: 8, invalido: null });
    expect(lerRepsFeitas('10')).toEqual({ reps: 10, invalido: null });
    expect(lerRepsFeitas('falhou')).toEqual({ reps: null, invalido: 'falhou' });
    expect(lerRepsFeitas(' ')).toEqual({ reps: null, invalido: null });
    expect(lerRepsFeitas(undefined)).toEqual({ reps: null, invalido: null });
  });

  it('lerE1rm', () => {
    expect(lerE1rm('205x1')).toEqual({ cargaKg: 205, reps: 1, texto: '205x1' });
    expect(lerE1rm('157,5x1')).toEqual({ cargaKg: 157.5, reps: 1, texto: '157,5x1' });
    expect(lerE1rm('180 kg x 3')).toEqual({ cargaKg: 180, reps: 3, texto: '180 kg x 3' });
    expect(lerE1rm('200')).toEqual({ cargaKg: 200, reps: 1, texto: '200' });
    expect(lerE1rm(220)).toEqual({ cargaKg: 220, reps: 1, texto: '220' });
    expect(lerE1rm(0)).toBeNull();
    expect(lerE1rm('0x1')).toBeNull();
    expect(lerE1rm('muito')).toBeNull();
    expect(lerE1rm(' ')).toBeNull();
    expect(lerE1rm(undefined)).toBeNull();
  });

  it('lerData', () => {
    expect(lerData({ data: '2026-11-23' })).toBe('2026-11-23');
    expect(lerData('23/11/2026')).toBe('2026-11-23');
    expect(lerData('2026-11-23')).toBe('2026-11-23');
    expect(lerData('semana 1')).toBeNull();
    expect(lerData(' ')).toBeNull();
    expect(lerData(undefined)).toBeNull();
  });

  it('lerNota e lerSimNao', () => {
    expect(lerNota(5)).toBe(5);
    expect(lerNota('3')).toBe(3);
    expect(lerNota(6)).toBeNull();
    expect(lerNota(undefined)).toBeNull();
    expect(lerSimNao('Sim')).toBe(true);
    expect(lerSimNao('NÃO')).toBe(false);
    expect(lerSimNao(true)).toBe(true);
    expect(lerSimNao('talvez')).toBeNull();
  });
});
