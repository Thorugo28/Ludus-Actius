import { Workbook } from 'exceljs';
import { lerXlsx, normalizarValor } from './ler-xlsx';
import { ErroPlanilha } from './planilha.types';

async function gerarXlsx(): Promise<ArrayBuffer> {
  const livro = new Workbook();
  const aba = livro.addWorksheet('Planilha 1');
  aba.getCell('C2').value = 'Ludus Actius - Preparação física';
  aba.mergeCells('J3:S13');
  aba.getCell('J3').value = 'Objetivos';
  aba.getCell('Q19').value = new Date(Date.UTC(2026, 6, 6));
  aba.getCell('B20').value = { richText: [{ text: 'Supino ' }, { text: 'TNG' }] };
  aba.getCell('E20').value = { formula: 'A1*2', result: 120 };
  aba.getCell('R20').value = { text: 'vídeo', hyperlink: 'https://exemplo.test/v' };
  aba.getCell('E21').value = '   ';
  livro.addWorksheet('Informaçoes Relevantes').getCell('B17').value = 'Recomendações';
  const buffer = await livro.xlsx.writeBuffer();
  return buffer as ArrayBuffer;
}

describe('lerXlsx', () => {
  it('lê só as células com valor, normalizadas, e a primeira célula das faixas mescladas', async () => {
    const bruta = await lerXlsx(await gerarXlsx(), 'teste.xlsx');
    expect(bruta.arquivo).toBe('teste.xlsx');
    expect(bruta.abas.map((a) => a.nome)).toEqual(['Planilha 1', 'Informaçoes Relevantes']);
    expect(bruta.abas[0].celulas).toEqual({
      C2: 'Ludus Actius - Preparação física',
      J3: 'Objetivos',
      Q19: { data: '2026-07-06' },
      B20: 'Supino TNG',
      E20: 120,
      R20: 'https://exemplo.test/v',
    });
  });

  it('arquivo que não é xlsx dá erro claro', async () => {
    const lixo = new TextEncoder().encode('não sou planilha').buffer as ArrayBuffer;
    await expect(lerXlsx(lixo, 'x.xlsx')).rejects.toBeInstanceOf(ErroPlanilha);
  });

  it('normalizarValor cobre os tipos do ExcelJS', () => {
    expect(normalizarValor({ value: null })).toBeNull();
    expect(normalizarValor({ value: true })).toBe(true);
    expect(normalizarValor({ value: Number.NaN })).toBeNull();
    expect(normalizarValor({ value: { error: '#N/A' } as never })).toBeNull();
    expect(
      normalizarValor({ value: { formula: 'X', result: { error: '#REF!' } } as never }),
    ).toBeNull();
    expect(normalizarValor({ value: { sharedFormula: 'A1', result: 'ok' } as never })).toBe('ok');
    expect(normalizarValor({ value: { text: 'só texto', hyperlink: '' } })).toBe('só texto');
  });
});
