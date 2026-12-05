import type { Cell, CellValue, Workbook } from 'exceljs';
import { ErroPlanilha, PlanilhaBruta, ValorCelula } from './planilha.types';

/**
 * Lê um .xlsx (baixado do Google Sheets) e devolve só as células com valor.
 * O ExcelJS é carregado sob demanda, só na tela de importar (02-convencoes: lazy).
 */
export async function lerXlsx(arquivo: ArrayBuffer, nomeArquivo: string): Promise<PlanilhaBruta> {
  const { Workbook: WorkbookCtor } = await carregarExcelJs();
  const livro: Workbook = new WorkbookCtor();
  try {
    await livro.xlsx.load(arquivo);
  } catch {
    throw new ErroPlanilha(
      'não consegui abrir o arquivo. Baixe a planilha pelo Google Sheets em Arquivo > Fazer download > Microsoft Excel (.xlsx).',
    );
  }
  return {
    arquivo: nomeArquivo,
    abas: livro.worksheets.map((aba) => {
      const celulas: Record<string, ValorCelula> = {};
      aba.eachRow({ includeEmpty: false }, (linha) => {
        linha.eachCell({ includeEmpty: false }, (celula) => {
          if (celula.isMerged && celula.master.address !== celula.address) return;
          const valor = normalizarValor(celula);
          if (valor !== null) celulas[celula.address] = valor;
        });
      });
      return { nome: aba.name, celulas };
    }),
  };
}

async function carregarExcelJs(): Promise<typeof import('exceljs')> {
  const modulo = await import('exceljs');
  // Pacote CommonJS: dependendo do bundler, as classes vêm no default.
  return (modulo as unknown as { default?: typeof import('exceljs') }).default ?? modulo;
}

/** Valor do ExcelJS → ValorCelula. Fórmula vira o resultado; texto rico, o texto; link, o endereço. */
export function normalizarValor(celula: Pick<Cell, 'value'>): ValorCelula | null {
  return converter(celula.value);
}

function converter(v: CellValue): ValorCelula | null {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return { data: dataIso(v) };
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string') return v.trim() === '' ? null : v;
  if ('richText' in v) return converter(v.richText.map((t) => t.text).join(''));
  if ('hyperlink' in v) return converter(v.hyperlink || (v.text as CellValue));
  if ('formula' in v || 'sharedFormula' in v) {
    const resultado = (v as { result?: unknown }).result;
    return typeof resultado === 'object' && resultado !== null && 'error' in resultado
      ? null
      : converter(resultado as CellValue);
  }
  return null; // erro (#N/A…) e outros tipos
}

/** O Sheets grava datas sem fuso; o ExcelJS as entrega como meia-noite UTC. */
function dataIso(d: Date): string {
  return d.toISOString().slice(0, 10);
}
