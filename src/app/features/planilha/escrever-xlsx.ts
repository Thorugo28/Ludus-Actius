import type {
  Alignment,
  Borders,
  Cell,
  DataValidation,
  Fill,
  Font,
  Style,
  Workbook,
  Worksheet,
} from 'exceljs';
import { ehData, endereco } from './celulas';
import { ValorCelula } from './planilha.types';
import { AbaExportacao, EstiloCelula, LivroExportacao, ModeloAba } from './v2/exportacao.types';

/**
 * Escreve o livro montado pelo exportador num .xlsx (ExcelJS sob demanda, como na leitura).
 * Cores do modelo v2: vermelho #CC0000 nos títulos, cinza claro nas células, faixas #434343.
 */

const MIME_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

interface Estilo {
  font?: Partial<Font>;
  fill?: Fill;
  alignment?: Partial<Alignment>;
  border?: Partial<Borders>;
}

const solido = (argb: string): Fill => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
const fino = { style: 'thin' as const, color: { argb: 'FF999999' } };
const borda: Partial<Borders> = { top: fino, left: fino, bottom: fino, right: fino };
const FONTE = 'Arial';

const ESTILOS: Record<EstiloCelula, Estilo> = {
  marca: {
    font: { name: FONTE, size: 14, bold: true, color: { argb: 'FFFFFFFF' } },
    fill: solido('FF111111'),
    alignment: { horizontal: 'center', vertical: 'middle' },
  },
  titulo: {
    font: { name: FONTE, size: 11, bold: true, color: { argb: 'FF000000' } },
    fill: solido('FFCC0000'),
    alignment: { horizontal: 'center', vertical: 'middle', wrapText: true },
    border: borda,
  },
  rotulo: {
    font: { name: FONTE, size: 11, bold: true },
    fill: solido('FFF2F2F2'),
    alignment: { horizontal: 'right', vertical: 'middle' },
    border: borda,
  },
  valor: {
    font: { name: FONTE, size: 11 },
    fill: solido('FFF2F2F2'),
    alignment: { horizontal: 'left', vertical: 'middle' },
    border: borda,
  },
  cabecalho: {
    font: { name: FONTE, size: 11, bold: true, color: { argb: 'FF000000' } },
    fill: solido('FFCC0000'),
    alignment: { horizontal: 'center', vertical: 'middle', wrapText: true },
    border: borda,
  },
  subcabecalho: {
    font: { name: FONTE, size: 9, bold: true, color: { argb: 'FF000000' } },
    fill: solido('FFCC0000'),
    alignment: { horizontal: 'center', vertical: 'middle', wrapText: true },
    border: borda,
  },
  exercicio: {
    font: { name: FONTE, size: 11, bold: true },
    fill: solido('FFF3F3F3'),
    alignment: { horizontal: 'left', vertical: 'middle', wrapText: true },
    border: borda,
  },
  celula: {
    font: { name: FONTE, size: 11 },
    fill: solido('FFF3F3F3'),
    alignment: { horizontal: 'center', vertical: 'middle' },
    border: borda,
  },
  celulaTexto: {
    font: { name: FONTE, size: 10 },
    fill: solido('FFF3F3F3'),
    alignment: { horizontal: 'center', vertical: 'middle', wrapText: true },
    border: borda,
  },
  feedbackRotulo: {
    font: { name: FONTE, size: 9 },
    fill: solido('FFF3F3F3'),
    alignment: { horizontal: 'center', vertical: 'middle', wrapText: true },
    border: borda,
  },
  feedbackValor: {
    font: { name: FONTE, size: 11, bold: true },
    fill: solido('FFFFFFFF'),
    alignment: { horizontal: 'center', vertical: 'middle' },
    border: borda,
  },
  textoLivre: {
    font: { name: FONTE, size: 10 },
    fill: solido('FFFFFFFF'),
    alignment: { horizontal: 'left', vertical: 'top', wrapText: true },
    border: borda,
  },
  rpeNota: {
    font: { name: FONTE, size: 11, bold: true },
    fill: solido('FFCC0000'),
    alignment: { horizontal: 'center', vertical: 'middle' },
    border: borda,
  },
  rpeDescricao: {
    font: { name: FONTE, size: 10, bold: true },
    fill: solido('FFCCCCCC'),
    alignment: { horizontal: 'center', vertical: 'middle', wrapText: true },
  },
  faixa: { fill: solido('FF434343') },
};

async function carregarExcelJs(): Promise<typeof import('exceljs')> {
  const modulo = await import('exceljs');
  return (modulo as unknown as { default?: typeof import('exceljs') }).default ?? modulo;
}

/** Planilha v2 em branco do Miguel (estilos, logo, larguras), servida junto com o app. */
export const CAMINHO_MODELO_V2 = 'modelos/planilha-v2-modelo.xlsx';

let modeloEmCache: Promise<ArrayBuffer | null> | null = null;

/** Baixa o modelo uma vez. Sem ele (offline, erro), a exportação usa o estilo próprio. */
export function carregarModeloV2(): Promise<ArrayBuffer | null> {
  modeloEmCache ??= fetch(new URL(CAMINHO_MODELO_V2, document.baseURI))
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .catch(() => null)
    .then((b) => {
      if (!b) modeloEmCache = null;
      return b;
    });
  return modeloEmCache;
}

/**
 * Livro do exportador → bytes do .xlsx. Com o modelo, as abas saem com a cara da planilha
 * do Miguel (estilos, larguras, logo); sem ele, com o estilo aproximado de `ESTILOS`.
 */
export async function escreverXlsx(
  livro: LivroExportacao,
  modelo?: ArrayBuffer | null,
): Promise<ArrayBuffer> {
  const { Workbook: WorkbookCtor } = await carregarExcelJs();
  const wb: Workbook = new WorkbookCtor();
  wb.creator = 'Portal Ludus Actius';
  let base: Workbook | null = null;
  if (modelo) {
    base = new WorkbookCtor();
    await base.xlsx.load(modelo);
  }
  const imagens = new Map<number, number>();
  for (const aba of livro.abas) {
    const ws = wb.addWorksheet(aba.nome);
    const molde = aba.modelo && base?.getWorksheet(aba.modelo.aba);
    if (base && molde && aba.modelo) {
      escreverComModelo({ wb, base, imagens }, molde, ws, aba, aba.modelo);
    } else escreverAba(ws, aba);
  }
  return (await wb.xlsx.writeBuffer()) as ArrayBuffer;
}

/** Mesmo que `escreverXlsx`, já como Blob para baixar no navegador. */
export async function gerarBlobXlsx(
  livro: LivroExportacao,
  modelo?: ArrayBuffer | null,
): Promise<Blob> {
  return new Blob([await escreverXlsx(livro, modelo)], { type: MIME_XLSX });
}

// ---------------------------------------------------------------------------
// Com a planilha modelo
// ---------------------------------------------------------------------------

interface Livros {
  readonly wb: Workbook;
  readonly base: Workbook;
  /** Imagem do modelo → imagem já incluída no livro novo (a logo entra uma vez só). */
  readonly imagens: Map<number, number>;
}

function escreverComModelo(
  { wb, base, imagens }: Livros,
  molde: Worksheet,
  ws: Worksheet,
  aba: AbaExportacao,
  modelo: ModeloAba,
): void {
  const ultimaColuna = molde.columnCount;
  ws.properties.defaultRowHeight = molde.properties.defaultRowHeight;
  if (molde.properties.defaultColWidth)
    ws.properties.defaultColWidth = molde.properties.defaultColWidth;
  for (let c = 1; c <= ultimaColuna; c++) {
    const largura = molde.getColumn(c).width;
    if (largura) ws.getColumn(c).width = largura;
  }
  ws.views = [{ showGridLines: false }];

  const linhas = modelo.linhas;
  const origem = (r: number): number | undefined => (linhas ? linhas[r] : r);
  const ultimaLinha = linhas ? Math.max(...Object.keys(linhas).map(Number)) : molde.rowCount;
  for (let r = 1; r <= ultimaLinha; r++) {
    const de = origem(r);
    if (de === undefined) continue;
    const linhaMolde = molde.getRow(de);
    if (linhaMolde.height) ws.getRow(r).height = linhaMolde.height;
    for (let c = 1; c <= ultimaColuna; c++) {
      const fonte = linhaMolde.getCell(c);
      const destino = ws.getCell(r, c);
      destino.style = comFonteSegura(copiar(fonte.style));
      if (!linhas && !(fonte.isMerged && fonte.master !== fonte))
        destino.value = valorDoModelo(fonte);
    }
  }

  const mesclas = linhas ? aba.mesclas : mesclasDoModelo(molde);
  for (const faixa of mesclas) ws.mergeCells(faixa);

  if (linhas) {
    for (const end of aba.comoTexto) ws.getCell(end).numFmt = '@';
    const ignorar = new Set(modelo.ignorar);
    for (const [end, valor] of Object.entries(aba.celulas)) {
      if (!ignorar.has(end)) escreverValor(ws.getCell(end), valor);
    }
    for (const lista of aba.listas) {
      for (const end of lista.celulas) {
        ws.getCell(end).dataValidation = {
          type: 'list',
          allowBlank: true,
          showErrorMessage: true,
          formulae: [`"${lista.opcoes.join(',')}"`],
        };
      }
    }
    ajustarAlturas(ws, aba, new Set(modelo.linhasDeTexto));
  } else {
    const validacoes = (
      molde as unknown as { dataValidations: { model: Record<string, DataValidation> } }
    ).dataValidations.model;
    for (const [end, dv] of Object.entries(validacoes)) ws.getCell(end).dataValidation = dv;
    for (const end of modelo.sobrescrever ?? []) {
      const valor = aba.celulas[end];
      const c = ws.getCell(end);
      if (valor === undefined) c.value = null;
      else escreverValor(c, valor);
    }
  }

  for (const imagem of molde.getImages()) {
    const idModelo = Number(imagem.imageId);
    const midia = base.getImage(idModelo);
    if (!midia?.buffer || !midia.extension) continue;
    let id = imagens.get(idModelo);
    if (id === undefined) {
      id = wb.addImage({
        buffer: midia.buffer as never,
        extension: (String(midia.extension) === 'jpg' ? 'jpeg' : midia.extension) as
          'png' | 'jpeg' | 'gif',
      });
      imagens.set(idModelo, id);
    }
    const tl = imagem.range.tl;
    const ancora = endereco(tl.nativeCol + 1, tl.nativeRow + 1);
    const faixa = mesclas.find((m) => m.split(':')[0] === ancora) ?? `${ancora}:${ancora}`;
    ws.addImage(id, encaixar(ws, faixa, midia.buffer as unknown as Uint8Array));
  }
}

/**
 * O Sheets exporta a fonte da planilha como "Droid Sans", que ele mesmo não tem: ao abrir de
 * volta, troca por uma fonte decorativa ilegível. Fora das fontes comuns, vai Arial.
 */
const FONTES_SEGURAS = new Set(['Arial', 'Calibri', 'Roboto', 'Verdana', 'Times New Roman']);
function comFonteSegura(estilo: Partial<Style>): Partial<Style> {
  if (!estilo.font) return estilo;
  const nome = estilo.font.name;
  const font: Partial<Font> = {
    ...estilo.font,
    name: nome && FONTES_SEGURAS.has(nome) ? nome : FONTE,
  };
  delete font.family;
  delete font.scheme; // "minor" faria o Sheets usar a fonte do tema, não a do nome
  return { ...estilo, font };
}

/** Valor de uma célula do modelo; fórmula compartilhada vira fórmula comum (já traduzida). */
function valorDoModelo(c: Cell): Cell['value'] {
  if (c.type === 6 /* ValueType.Formula */) {
    return { formula: c.formula, result: c.result } as Cell['value'];
  }
  return c.value;
}

function escreverValor(c: Cell, valor: ValorCelula): void {
  c.value = paraExcel(valor);
  if (ehData(valor)) c.numFmt = 'dd/mm/yyyy';
}

function mesclasDoModelo(ws: Worksheet): string[] {
  const merges = (ws.model as unknown as { merges?: string[] }).merges;
  return [...(merges ?? [])];
}

function copiar<T>(v: T): T {
  return v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T);
}

/** Larguras do Excel (caracteres) e alturas (pontos) em pixels de tela. */
const pxColuna = (ws: Worksheet, c: number) =>
  Math.round((ws.getColumn(c).width ?? ws.properties.defaultColWidth ?? 8.43) * 7 + 5);
const pxLinha = (ws: Worksheet, r: number) =>
  Math.round(((ws.getRow(r).height ?? ws.properties.defaultRowHeight ?? 15) * 4) / 3);

/**
 * O Sheets exporta a logo como imagem minúscula ancorada na célula; aqui ela ocupa a área
 * mesclada onde está, centralizada e sem distorcer.
 */
function encaixar(
  ws: Worksheet,
  faixa: string,
  png: Uint8Array,
): { tl: { col: number; row: number }; ext: { width: number; height: number } } {
  const [de, ate = de] = faixa.split(':');
  const a = posicao(de);
  const b = posicao(ate);
  const larguras = Array.from({ length: b.col - a.col + 1 }, (_, i) => pxColuna(ws, a.col + i));
  const alturas = Array.from({ length: b.row - a.row + 1 }, (_, i) => pxLinha(ws, a.row + i));
  const w = larguras.reduce((x, y) => x + y, 0);
  const h = alturas.reduce((x, y) => x + y, 0);
  const [iw, ih] = dimensoes(png) ?? [w, h];
  const escala = Math.min((w * 0.92) / iw, (h * 0.92) / ih);
  const width = Math.round(iw * escala);
  const height = Math.round(ih * escala);
  return {
    tl: {
      col: a.col - 1 + fracao(larguras, (w - width) / 2),
      row: a.row - 1 + fracao(alturas, (h - height) / 2),
    },
    ext: { width, height },
  };
}

/** Deslocamento em px → posição fracionária em colunas/linhas (como o ExcelJS espera). */
function fracao(tamanhos: readonly number[], px: number): number {
  let i = 0;
  let resto = px;
  while (i < tamanhos.length - 1 && resto >= tamanhos[i]) resto -= tamanhos[i++];
  return i + resto / tamanhos[i];
}

function posicao(end: string): { col: number; row: number } {
  const m = /^([A-Z]+)(\d+)$/.exec(end)!;
  const col = [...m[1]].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
  return { col, row: Number(m[2]) };
}

/** Largura e altura de um PNG (cabeçalho IHDR) ou JPEG (marcador SOF). */
function dimensoes(b: Uint8Array): [number, number] | null {
  if (b[0] === 0x89 && b[1] === 0x50) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    return [v.getUint32(16), v.getUint32(20)];
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) return null;
      const marca = b[i + 1];
      const tamanho = (b[i + 2] << 8) | b[i + 3];
      if (marca >= 0xc0 && marca <= 0xc3) {
        return [(b[i + 7] << 8) | b[i + 8], (b[i + 5] << 8) | b[i + 6]];
      }
      i += 2 + tamanho;
    }
  }
  return null;
}

/** Texto que quebra em várias linhas (ex.: "3 idas e 2 voltas") ganha altura, como no Sheets. */
function ajustarAlturas(ws: Worksheet, aba: AbaExportacao, linhas: ReadonlySet<number>): void {
  const mescladas = new Set(aba.mesclas.flatMap((m) => (m.includes(':') ? [m.split(':')[0]] : [])));
  const porLinha = new Map<number, number>();
  for (const [end, valor] of Object.entries(aba.celulas)) {
    if (typeof valor !== 'string' || mescladas.has(end)) continue;
    const { col, row } = posicao(end);
    if (!linhas.has(row)) continue;
    const caracteresPorLinha = Math.max(1, Math.floor((pxColuna(ws, col) - 8) / 7.5));
    const quebras = valor
      .split('\n')
      .reduce((n, parte) => n + linhasQuebradas(parte, caracteresPorLinha), 0);
    if (quebras > 1) porLinha.set(row, Math.max(porLinha.get(row) ?? 1, quebras));
  }
  for (const [row, quebras] of porLinha) {
    const atual = ws.getRow(row).height ?? 15;
    ws.getRow(row).height = Math.max(atual, Math.min(quebras, 4) * 14 + 4);
  }
}

/** Quantas linhas o texto ocupa quebrando por palavra (como o Sheets faz). */
function linhasQuebradas(texto: string, largura: number): number {
  let linhas = 1;
  let usado = 0;
  for (const palavra of texto.split(' ')) {
    const tam = palavra.length;
    if (usado === 0) usado = tam;
    else if (usado + 1 + tam <= largura) usado += 1 + tam;
    else {
      linhas++;
      usado = tam;
    }
    while (usado > largura) {
      linhas++;
      usado -= largura;
    }
  }
  return linhas;
}

function escreverAba(ws: Worksheet, aba: AbaExportacao): void {
  for (const [col, largura] of Object.entries(aba.larguras)) ws.getColumn(col).width = largura;
  for (const [end, nome] of Object.entries(aba.estilos)) {
    const c = ws.getCell(end);
    const e = ESTILOS[nome];
    if (e.font) c.font = e.font;
    if (e.fill) c.fill = e.fill;
    if (e.alignment) c.alignment = e.alignment;
    if (e.border) c.border = e.border;
  }
  for (const end of aba.comoTexto) ws.getCell(end).numFmt = '@';
  for (const [end, valor] of Object.entries(aba.celulas)) {
    const c = ws.getCell(end);
    c.value = paraExcel(valor);
    if (ehData(valor)) c.numFmt = 'dd/mm/yyyy';
  }
  for (const faixa of aba.mesclas) ws.mergeCells(faixa);
  for (const lista of aba.listas) {
    for (const end of lista.celulas) {
      ws.getCell(end).dataValidation = {
        type: 'list',
        allowBlank: true,
        formulae: [`"${lista.opcoes.join(',')}"`],
      };
    }
  }
  ws.views = [{ showGridLines: false }];
}

/** Datas sem hora: meia-noite UTC, como o Sheets grava (o leitor desfaz igual). */
function paraExcel(v: ValorCelula): string | number | boolean | Date {
  return ehData(v) ? new Date(`${v.data}T00:00:00Z`) : v;
}
