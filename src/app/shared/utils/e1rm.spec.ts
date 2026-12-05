import { TABELA_RPE, e1rmDeMarca, estimarE1rm, percentualDo1rm, rpeDaPrescricao } from './e1rm';

describe('e1rm (tabela de RPE do RTS)', () => {
  it('a tabela tem RPE 6,5 a 10 e 10 colunas de reps', () => {
    expect(Object.keys(TABELA_RPE).sort()).toEqual(
      ['10', '6.5', '7', '7.5', '8', '8.5', '9', '9.5'].sort(),
    );
    Object.values(TABELA_RPE).forEach((linha) => expect(linha).toHaveLength(10));
  });

  it('cada meio ponto de RPE a menos equivale a uma "rep na reserva" a mais', () => {
    expect(percentualDo1rm(1, 9)).toBe(percentualDo1rm(2, 10));
    expect(percentualDo1rm(3, 8)).toBe(percentualDo1rm(5, 10));
  });

  it('percentual por reps e RPE; fora da tabela é nulo', () => {
    expect(percentualDo1rm(1, 10)).toBe(100);
    expect(percentualDo1rm(5, 7.5)).toBe(79.9);
    expect(percentualDo1rm(7.3 as number, 8)).toBeNull();
    expect(percentualDo1rm(0, 8)).toBeNull();
    expect(percentualDo1rm(11, 10)).toBeNull();
    expect(percentualDo1rm(5, 6)).toBeNull();
  });

  it('RPE quebrado é arredondado para o meio ponto', () => {
    expect(percentualDo1rm(1, 9.3)).toBe(97.8);
  });

  it('estima o E1RM com uma casa', () => {
    expect(estimarE1rm(140, 5, 7.5)).toBe(175.2);
    expect(estimarE1rm(100, 3, 8)).toBe(115.9);
    expect(estimarE1rm(200, 1, 10)).toBe(200);
  });

  it('sem carga, reps ou RPE não estima', () => {
    expect(estimarE1rm(null, 5, 8)).toBeNull();
    expect(estimarE1rm(100, null, 8)).toBeNull();
    expect(estimarE1rm(100, 5, null)).toBeNull();
    expect(estimarE1rm(0, 5, 8)).toBeNull();
    expect(estimarE1rm(100, 12, 8)).toBeNull();
  });

  it('RPE da prescrição: alvo ou meio da faixa', () => {
    expect(rpeDaPrescricao(8, 8)).toBe(8);
    expect(rpeDaPrescricao(7, 8)).toBe(7.5);
    expect(rpeDaPrescricao(6, 7)).toBe(6.5);
    expect(rpeDaPrescricao(null, 9)).toBe(9);
    expect(rpeDaPrescricao(7, null)).toBe(7);
    expect(rpeDaPrescricao(null, null)).toBeNull();
  });

  it('marca do treinador: usa o E1RM informado; sem ele, trata carga × reps como máxima', () => {
    expect(e1rmDeMarca(170, 4, 200)).toBe(200);
    expect(e1rmDeMarca(205, 1, null)).toBe(205);
    expect(e1rmDeMarca(170, 4, null)).toBe(190.6);
    expect(e1rmDeMarca(100, 15, null)).toBe(100);
  });
});
