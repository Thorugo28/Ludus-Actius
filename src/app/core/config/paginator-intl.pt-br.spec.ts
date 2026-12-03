import { PaginatorIntlPtBr } from './paginator-intl.pt-br';

describe('PaginatorIntlPtBr', () => {
  const intl = new PaginatorIntlPtBr();

  it('traduz os rótulos', () => {
    expect(intl.itemsPerPageLabel).toBe('Itens por página');
    expect(intl.nextPageLabel).toBe('Próxima página');
  });

  it('monta a faixa de itens', () => {
    expect(intl.getRangeLabel(0, 10, 0)).toBe('0 de 0');
    expect(intl.getRangeLabel(0, 10, 25)).toBe('1 – 10 de 25');
    expect(intl.getRangeLabel(2, 10, 25)).toBe('21 – 25 de 25');
  });
});
