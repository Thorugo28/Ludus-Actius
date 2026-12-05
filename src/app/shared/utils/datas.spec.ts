import { dataCurta, dataRelativa } from './datas';

describe('datas', () => {
  const agora = new Date(2026, 11, 4, 10, 0);
  const dias = (n: number) => new Date(2026, 11, 4 - n, 20, 0).toISOString();

  it('data relativa', () => {
    expect(dataRelativa(dias(0), agora)).toBe('hoje');
    expect(dataRelativa(dias(-1), agora)).toBe('hoje');
    expect(dataRelativa(dias(1), agora)).toBe('ontem');
    expect(dataRelativa(dias(5), agora)).toBe('há 5 dias');
    expect(dataRelativa(dias(15), agora)).toBe('há 2 semanas');
    expect(dataRelativa(dias(70), agora)).toBe(dataCurta(dias(70)));
  });

  it('data curta aceita data sem hora', () => {
    expect(dataCurta('2026-11-23')).toBe('23/11/2026');
  });
});
