import {
  arredondarCarga,
  cargaParaCampo,
  formatarNumero,
  lerCarga,
  lerReps,
  rotuloCarga,
  rotuloReps,
  rotuloRpe,
} from './cargas';

describe('cargas', () => {
  it('formata número com vírgula', () => {
    expect(formatarNumero(157.5)).toBe('157,5');
    expect(formatarNumero(80)).toBe('80');
  });

  it('arredonda para baixo em múltiplos de 2,5 kg', () => {
    expect(arredondarCarga(0.9 * 205)).toBe(182.5);
    expect(arredondarCarga(150)).toBe(150);
    expect(arredondarCarga(0.6 * 157.5)).toBe(92.5);
  });

  it.each([
    ['157,5', 157.5, null],
    ['80kg', 80, null],
    ['80 KG', 80, null],
    ['100.5', 100.5, null],
    ['PC', null, 'PC'],
    ['ktb amarelo', null, 'ktb amarelo'],
    ['  ', null, null],
  ])('lê a carga "%s"', (entrada, kg, texto) => {
    expect(lerCarga(entrada)).toEqual({ cargaKg: kg, cargaTexto: texto });
  });

  it('lê repetições inteiras e ignora o resto', () => {
    expect(lerReps('8')).toBe(8);
    expect(lerReps(' 12 ')).toBe(12);
    expect(lerReps('6 a 10')).toBeNull();
    expect(lerReps('')).toBeNull();
    expect(lerReps('-1')).toBeNull();
  });

  it('monta o valor do campo de peso', () => {
    expect(cargaParaCampo(97.5, null)).toBe('97,5');
    expect(cargaParaCampo(null, 'PC')).toBe('PC');
    expect(cargaParaCampo(null, null)).toBe('');
  });

  it('monta rótulos de leitura', () => {
    expect(rotuloCarga(80, null)).toBe('80 kg');
    expect(rotuloCarga(null, 'PC')).toBe('PC');
    expect(rotuloCarga(null, ' ')).toBeNull();
    expect(rotuloRpe(7, 7)).toBe('7');
    expect(rotuloRpe(6, 7)).toBe('6–7');
    expect(rotuloRpe(8, null)).toBe('8');
    expect(rotuloRpe(null, null)).toBeNull();
    expect(rotuloReps(6, 10, null)).toBe('6 a 10');
    expect(rotuloReps(8, 8, null)).toBe('8');
    expect(rotuloReps(null, null, '15seg')).toBe('15seg');
    expect(rotuloReps(null, null, null)).toBeNull();
  });
});
