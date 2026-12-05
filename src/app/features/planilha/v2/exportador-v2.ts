import { endereco, indiceColuna, letraColuna } from '../celulas';
import { Levantamento, ValorCelula } from '../planilha.types';
import { MARCADOR_SERIES_EXTRAS } from './assinatura-v2';
import {
  AbaExportacao,
  DiaExportacao,
  EstiloCelula,
  ExercicioExportacao,
  ListaSuspensa,
  LivroExportacao,
  ModeloAba,
  PlanilhaExportacao,
  SemanaExportacao,
  SerieExportacao,
} from './exportacao.types';

/**
 * Exportador do template "Planilha de treinamento v2" (especificação, Exportação).
 * Monta o livro célula a célula no mesmo layout que o importador v2 lê:
 * uma aba "Planilha N" por semana, mais "Informaçoes Relevantes" e "Planos de Competição".
 *
 * - Cada dia ganha uma linha por exercício (dia vazio: 4 linhas em branco, como o modelo).
 * - Séries realizadas vão para F…O (até 5). Da 6ª em diante entram como texto nos
 *   Comentários do dia, depois de `MARCADOR_SERIES_EXTRAS` (o importador ignora esse trecho).
 * - Texto original volta como texto ("PC", "6 a 10"); faixa de RPE vira "6-7" em célula
 *   com formato texto, para o Sheets não transformar em data.
 */

export { MARCADOR_SERIES_EXTRAS };

export const NOME_ABA_INFORMACOES = 'Informaçoes Relevantes';
export const NOME_ABA_COMPETICAO = 'Planos de Competição';

const TITULO = 'Ludus Actius - Preparação física';
const TITULO_INFORMACOES = 'Ludus Actius - Powerlifting';
const ROTULOS_DIA = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const COLUNAS_SERIE = ['F', 'H', 'J', 'L', 'N'];
const MAX_SERIES_NA_GRADE = COLUNAS_SERIE.length;
const LINHAS_DIA_VAZIO = 4;
const PRIMEIRO_BLOCO = 15;

/** Aba semanal da planilha modelo e as linhas do bloco "Segunda" que servem de molde. */
export const NOME_ABA_MODELO_SEMANAL = 'Planilha Semanal';
const MOLDE = { titulo: 15, cabecalho: 16, subcabecalho: 17, exercicio: 18, feedback: 22, vao: 23 };
/** Linhas cinza depois do último dia, como no modelo. */
const LINHAS_DE_SOBRA = 3;

/** Escala de RPE do modelo (U3:AB11), texto do treinador. */
export const ESCALA_RPE_PLANILHA: readonly (readonly [number | string, string])[] = [
  [10, 'ESFORÇO MÁXIMO - Não faria mais repetições, nem colocaria mais peso'],
  [9.5, 'Não faria mais repetições, mas talvez consiga aumentar levemente a carga'],
  [9, 'Faria +1 repetição'],
  [8.5, 'Faria +1 repetição, talvez 2'],
  [8, 'Faria +2 repetições'],
  [7.5, 'Faria +2 repetição, talvez 3'],
  [7, 'Faria +3 repetições'],
  ['5 - 6', 'Faria +4-5 repetições'],
  ['1 - 4', 'Sensação de esforço baixissima'],
];

const PERCENTUAIS = [1, 0.975, 0.95, 0.925, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.55, 0.5];

const LARGURAS_SEMANA: Readonly<Record<string, number>> = {
  A: 2.4,
  B: 30.2,
  C: 11.6,
  D: 11.6,
  E: 11.6,
  F: 6.4,
  G: 6.4,
  H: 6.4,
  I: 6.4,
  J: 6.4,
  K: 6.4,
  L: 6.4,
  M: 6.4,
  N: 6.4,
  O: 6.4,
  P: 12.8,
  Q: 6.4,
  R: 8,
  S: 11.6,
  T: 2.4,
  U: 10.1,
  V: 3.8,
  W: 10.1,
  X: 2.4,
  Y: 3.8,
  Z: 12,
  AA: 32.2,
  AB: 12,
  AC: 2.4,
};

/** Monta um livro com coordenadas, valores e estilos. */
class Aba {
  private readonly celulas: Record<string, ValorCelula> = {};
  private readonly estilos: Record<string, EstiloCelula> = {};
  private readonly mesclas: string[] = [];
  private readonly comoTexto: string[] = [];
  private readonly listas = new Map<string, string[]>();
  private modelo?: ModeloAba;
  private readonly linhasModelo: Record<number, number> = {};

  constructor(
    private readonly nome: string,
    private readonly larguras: Readonly<Record<string, number>>,
  ) {}

  /** Escreve valor (se houver) e estilo. Valor vazio/nulo deixa a célula só com o estilo. */
  por(end: string, valor: ValorCelula | null | undefined, estilo?: EstiloCelula): this {
    if (valor !== null && valor !== undefined && valor !== '') this.celulas[end] = valor;
    if (estilo) this.estilos[end] = estilo;
    return this;
  }

  /** Mescla a faixa e pinta todas as células dela com o estilo. */
  mesclar(faixa: string, estilo?: EstiloCelula): this {
    const [de, ate] = faixa.split(':');
    if (ate && de !== ate) this.mesclas.push(faixa);
    if (estilo) this.pintar(faixa, estilo);
    return this;
  }

  pintar(faixa: string, estilo: EstiloCelula): this {
    for (const end of enderecos(faixa)) this.estilos[end] ??= estilo;
    return this;
  }

  texto(end: string): this {
    this.comoTexto.push(end);
    return this;
  }

  lista(end: string, opcoes: readonly string[]): this {
    const chave = opcoes.join('\u0000');
    const celulas = this.listas.get(chave) ?? [];
    celulas.push(end);
    this.listas.set(chave, celulas);
    return this;
  }

  /** A linha `linha` imita a linha `doModelo` da aba modelo (estilo e altura). */
  comoNoModelo(linha: number, doModelo: number): this {
    this.linhasModelo[linha] = doModelo;
    return this;
  }

  usarModelo(aba: string, sobrescrever?: readonly string[]): this {
    if (sobrescrever) {
      this.modelo = { aba, sobrescrever };
      return this;
    }
    const linhasDeTexto = Object.entries(this.linhasModelo)
      .filter(([, doModelo]) => doModelo === MOLDE.exercicio)
      .map(([linha]) => Number(linha));
    // A1 é onde o modelo tem a logo: o texto "LUDUS ACTIUS" só serve sem modelo.
    this.modelo = { aba, linhas: this.linhasModelo, linhasDeTexto, ignorar: ['A1'] };
    return this;
  }

  pronta(): AbaExportacao {
    const listas: ListaSuspensa[] = [...this.listas.entries()].map(([chave, celulas]) => ({
      opcoes: chave.split('\u0000'),
      celulas,
    }));
    return {
      nome: this.nome,
      celulas: this.celulas,
      estilos: this.estilos,
      mesclas: this.mesclas,
      larguras: this.larguras,
      comoTexto: this.comoTexto,
      listas,
      ...(this.modelo ? { modelo: this.modelo } : {}),
    };
  }
}

function enderecos(faixa: string): string[] {
  const [de, ate = de] = faixa.split(':');
  const a = /^([A-Z]+)(\d+)$/.exec(de);
  const b = /^([A-Z]+)(\d+)$/.exec(ate);
  if (!a || !b) throw new Error(`Faixa inválida: ${faixa}`);
  const lista: string[] = [];
  for (let l = Number(a[2]); l <= Number(b[2]); l++) {
    for (let c = indiceColuna(a[1]); c <= indiceColuna(b[1]); c++) lista.push(endereco(c, l));
  }
  return lista;
}

// ---------------------------------------------------------------------------
// Formatação dos valores (inverso dos interpretadores)
// ---------------------------------------------------------------------------

/** 157.5 → "157,5" */
export function numeroBrTexto(n: number): string {
  return String(n).replace('.', ',');
}

function carga(c: { cargaKg: number | null; cargaTexto: string | null }): ValorCelula | null {
  if (c.cargaTexto) return c.cargaTexto;
  return c.cargaKg;
}

function series(e: ExercicioExportacao): ValorCelula | null {
  return e.seriesTexto ?? e.seriesQtd;
}

function reps(e: ExercicioExportacao): ValorCelula | null {
  if (e.repsTexto) return e.repsTexto;
  if (e.repsMin === null) return null;
  return e.repsMax === null || e.repsMax === e.repsMin ? e.repsMin : `${e.repsMin} a ${e.repsMax}`;
}

/** RPE único vira número; faixa vira texto "6-7" (a célula vai com formato texto). */
export function rpe(min: number | null, max: number | null): ValorCelula | null {
  if (min === null) return null;
  if (max === null || max === min) return min;
  return `${numeroBrTexto(min)}-${numeroBrTexto(max)}`;
}

function simNao(v: boolean | null): string | null {
  return v === null ? null : v ? 'Sim' : 'Não';
}

/** "Agachamento pausado: S6 100 kg × 2; S7 PC × 8" */
function linhaSeriesExtras(e: ExercicioExportacao, extras: readonly SerieExportacao[]): string {
  const partes = extras.map((s) => {
    const peso = s.cargaTexto ?? (s.cargaKg === null ? '?' : `${numeroBrTexto(s.cargaKg)} kg`);
    return `S${s.numero} ${peso} × ${s.reps ?? '?'}`;
  });
  return `${e.nome}: ${partes.join('; ')}`;
}

/** Comentário do treinador + séries que não cabem nas 5 colunas. */
export function comentarioComExtras(dia: DiaExportacao): string | null {
  const linhas = dia.exercicios
    .map((e) => ({
      e,
      extras: e.series.filter((s) => s.numero > MAX_SERIES_NA_GRADE && temValor(s)),
    }))
    .filter((x) => x.extras.length > 0)
    .map((x) => linhaSeriesExtras(x.e, x.extras));
  const comentario = dia.comentario?.trim() || null;
  if (linhas.length === 0) return comentario;
  return [comentario, [MARCADOR_SERIES_EXTRAS, ...linhas].join('\n')].filter(Boolean).join('\n\n');
}

function temValor(s: SerieExportacao): boolean {
  return s.cargaKg !== null || s.cargaTexto !== null || s.reps !== null;
}

// ---------------------------------------------------------------------------
// Aba semanal
// ---------------------------------------------------------------------------

function cabecalhoSemanal(aba: Aba, p: PlanilhaExportacao, s: SemanaExportacao): void {
  aba.mesclar('A1:B13', 'marca').por('A1', 'LUDUS ACTIUS', 'marca');
  aba.mesclar('C2:G2', 'titulo').por('C2', TITULO, 'titulo');
  aba.mesclar('J2:S2', 'titulo').por('J2', 'Objetivos do ciclo:', 'titulo');
  aba.mesclar('J3:S13', 'textoLivre').por('J3', p.objetivosCiclo, 'textoLivre');
  aba.mesclar('U2:AB2', 'titulo').por('U2', 'Escala de RPE', 'titulo');
  ESCALA_RPE_PLANILHA.forEach(([nota, descricao], i) => {
    const linha = 3 + i;
    aba.por(`U${linha}`, nota, 'rpeNota');
    aba.mesclar(`V${linha}:AB${linha}`, 'rpeDescricao').por(`V${linha}`, descricao);
  });

  const campo = (linha: number, rotulo: string, valor: ValorCelula | null) => {
    aba.mesclar(`C${linha}:D${linha}`, 'rotulo').por(`C${linha}`, rotulo);
    aba.mesclar(`E${linha}:G${linha}`, 'valor').por(`E${linha}`, valor);
  };
  campo(3, 'Treinador:', p.treinador);
  campo(4, 'CREF:', null);
  aba.mesclar('C6:G6', 'titulo').por('C6', 'Informações do aluno:');
  campo(7, 'Nome:', p.aluno.nome);
  campo(8, 'Categoria:', p.aluno.categoria);
  campo(9, 'E1RM Agachamento:', marca(p, 'agachamento'));
  campo(10, 'E1RM Supino:', marca(p, 'supino'));
  campo(11, 'E1RM L. Terra:', marca(p, 'terra'));
  campo(12, 'Data:', s.dataInicio ? { data: s.dataInicio } : null);
  campo(13, 'Período:', s.periodo);
  aba.texto('E9').texto('E10').texto('E11');
}

/** E1RM no formato da planilha: "157,5x1". */
function marca(p: PlanilhaExportacao, lev: Levantamento): string | null {
  const m = p.e1rm[lev];
  return m ? `${numeroBrTexto(m.cargaKg)}x${m.reps}` : null;
}

/** Escreve o bloco de um dia a partir da linha L. Devolve a linha do próximo bloco. */
function blocoDoDia(aba: Aba, indice: number, dia: DiaExportacao | undefined, L: number): number {
  const h = L + 1;
  aba.mesclar(`B${L}:S${L}`, 'cabecalho').por(`B${L}`, ROTULOS_DIA[indice]);
  aba.mesclar(`U${L}:X${L}`, 'cabecalho').por(`U${L}`, 'Comentários');
  aba.mesclar(`Z${L}:AB${L}`, 'cabecalho').por(`Z${L}`, 'Feedback do aluno');

  for (const [col, rotulo] of [
    ['B', 'Exercícios'],
    ['C', 'Séries'],
    ['D', 'Repetições'],
    ['E', 'Peso'],
    ['P', 'Equipamento'],
    ['Q', 'RPE'],
    ['R', 'Vídeo'],
    ['S', 'Tempo de\nIntervalo'],
  ] as const) {
    aba.mesclar(`${col}${h}:${col}${h + 1}`, 'cabecalho').por(`${col}${h}`, rotulo);
  }
  COLUNAS_SERIE.forEach((col, i) => {
    const reps = letraColuna(indiceColuna(col) + 1);
    aba.mesclar(`${col}${h}:${reps}${h}`, 'cabecalho').por(`${col}${h}`, `Série ${i + 1}`);
    aba
      .por(`${col}${h + 1}`, 'Peso', 'subcabecalho')
      .por(`${reps}${h + 1}`, 'nº Reps', 'subcabecalho');
  });

  aba
    .comoNoModelo(L, MOLDE.titulo)
    .comoNoModelo(h, MOLDE.cabecalho)
    .comoNoModelo(h + 1, MOLDE.subcabecalho);
  const exercicios = dia?.descanso ? [] : (dia?.exercicios ?? []);
  let linha = h + 2;
  if (dia?.descanso) {
    aba.por(`B${linha}`, 'DESCANSO', 'exercicio').pintar(`C${linha}:S${linha}`, 'celula');
    linha++;
  } else if (exercicios.length === 0) {
    for (let i = 0; i < LINHAS_DIA_VAZIO; i++, linha++) {
      aba.pintar(`B${linha}`, 'exercicio').pintar(`C${linha}:S${linha}`, 'celula');
      aba.texto(`Q${linha}`);
    }
  }
  for (const e of exercicios) {
    linhaDeExercicio(aba, e, linha);
    linha++;
  }

  const F = linha;
  for (let r = h + 2; r < F; r++) aba.comoNoModelo(r, MOLDE.exercicio);
  aba.comoNoModelo(F, MOLDE.feedback).comoNoModelo(F + 1, MOLDE.vao);
  const fb = dia?.feedback ?? null;
  aba.por(`B${F}`, 'Satisfação geral com seu desempenho na sessão: ->', 'feedbackRotulo');
  aba.por(`C${F}`, fb?.satisfacao, 'feedbackValor').lista(`C${F}`, ['1', '2', '3', '4', '5']);
  aba
    .mesclar(`D${F}:E${F}`, 'feedbackRotulo')
    .por(`D${F}`, 'Grau de dificuldade geral da sessão: ->');
  aba.mesclar(`F${F}:G${F}`, 'feedbackValor').por(`F${F}`, fb?.dificuldade);
  aba.lista(`F${F}`, ['1', '2', '3', '4', '5']);
  aba
    .mesclar(`H${F}:M${F}`, 'feedbackRotulo')
    .por(
      `H${F}`,
      'Sentiu algum incômodo articular ou mal-estar durante a sessão?\nSe sim, descreva na sessão de feedback: ->',
    );
  aba.mesclar(`N${F}:O${F}`, 'feedbackValor').por(`N${F}`, simNao(fb?.incomodo ?? null));
  aba.lista(`N${F}`, ['Sim', 'Não']);
  aba
    .mesclar(`P${F}:R${F}`, 'feedbackRotulo')
    .por(`P${F}`, 'A dinâmica e o ritmo da sessão se encaixam na sua rotina? ->');
  aba.por(`S${F}`, simNao(fb?.ritmoOk ?? null), 'feedbackValor').lista(`S${F}`, ['Sim', 'Não']);

  aba.mesclar(`U${h}:X${F}`, 'textoLivre').por(`U${h}`, dia ? comentarioComExtras(dia) : null);
  aba.mesclar(`Z${h}:AB${F}`, 'textoLivre').por(`Z${h}`, fb?.texto || null);

  // Faixas escuras entre as colunas, como no modelo.
  for (const col of ['A', 'T', 'Y', 'AC']) aba.pintar(`${col}${L}:${col}${F}`, 'faixa');
  return F + 2;
}

function linhaDeExercicio(aba: Aba, e: ExercicioExportacao, linha: number): void {
  aba.pintar(`C${linha}:S${linha}`, 'celula');
  aba.por(`B${linha}`, e.nome, 'exercicio');
  aba.por(`C${linha}`, series(e));
  aba.por(`D${linha}`, reps(e));
  aba.por(`E${linha}`, carga(e));
  for (const s of e.series) {
    if (s.numero < 1 || s.numero > MAX_SERIES_NA_GRADE) continue;
    const col = COLUNAS_SERIE[s.numero - 1];
    aba.por(`${col}${linha}`, carga(s));
    aba.por(`${letraColuna(indiceColuna(col) + 1)}${linha}`, s.reps);
  }
  aba.por(`P${linha}`, e.equipamento, 'celulaTexto');
  aba.por(`Q${linha}`, rpe(e.rpeMin, e.rpeMax)).texto(`Q${linha}`);
  aba.por(`R${linha}`, e.videoUrl, 'celulaTexto');
  aba.por(`S${linha}`, e.intervaloTexto);
}

function abaSemanal(p: PlanilhaExportacao, s: SemanaExportacao, avisos: string[]): AbaExportacao {
  const aba = new Aba(`Planilha ${s.numero}`, LARGURAS_SEMANA);
  for (let r = 1; r < PRIMEIRO_BLOCO; r++) aba.comoNoModelo(r, r);
  cabecalhoSemanal(aba, p, s);
  for (const d of s.dias) {
    if (d.numero > ROTULOS_DIA.length) {
      avisos.push(
        `Semana ${s.numero}: o Dia ${d.numero} não cabe na planilha (vai até Domingo = Dia 7) e ficou de fora.`,
      );
    }
  }
  let L = PRIMEIRO_BLOCO;
  ROTULOS_DIA.forEach((_, i) => {
    L = blocoDoDia(
      aba,
      i,
      s.dias.find((d) => d.numero === i + 1),
      L,
    );
  });
  for (let r = L - 1; r < L - 1 + LINHAS_DE_SOBRA; r++) aba.comoNoModelo(r, MOLDE.vao);
  return aba.usarModelo(NOME_ABA_MODELO_SEMANAL).pronta();
}

// ---------------------------------------------------------------------------
// Abas de referência
// ---------------------------------------------------------------------------

function abaInformacoes(p: PlanilhaExportacao): AbaExportacao {
  const aba = new Aba(NOME_ABA_INFORMACOES, { A: 2.4, B: 40, E: 14, F: 16, H: 12, K: 12, N: 12 });
  aba.mesclar('A1:C13', 'marca').por('A1', 'LUDUS ACTIUS', 'marca');
  aba.mesclar('E2:F2', 'titulo').por('E2', TITULO_INFORMACOES);
  const campo = (linha: number, rotulo: string, valor: ValorCelula | null) =>
    aba.por(`E${linha}`, rotulo, 'rotulo').por(`F${linha}`, valor, 'valor');
  campo(3, 'Treinador:', p.treinador);
  aba.mesclar('E6:F6', 'titulo').por('E6', 'Informações');
  campo(7, 'Nome:', p.aluno.nome);
  campo(8, 'Categoria:', p.aluno.categoria);
  campo(10, 'Agachamento:', marca(p, 'agachamento'));
  campo(11, 'Supino:', marca(p, 'supino'));
  campo(12, 'L. Terra:', marca(p, 'terra'));

  // Tabela de % com os kg calculados pelo E1RM (passo de 2,5 kg).
  const tabela: [string, string, Levantamento, string][] = [
    ['H', 'I', 'agachamento', 'Agachamento'],
    ['K', 'L', 'supino', 'Supino'],
    ['N', 'O', 'terra', 'L. Terra'],
  ];
  for (const [colKg, colPct, lev, rotulo] of tabela) {
    aba.por(`${colKg}2`, rotulo, 'cabecalho').por(`${colPct}2`, '%', 'cabecalho');
    const e1rm = p.e1rm[lev];
    PERCENTUAIS.forEach((pct, i) => {
      const linha = 3 + i;
      const kg = e1rm ? Math.round((e1rm.cargaKg * pct) / 2.5) * 2.5 : null;
      aba.por(`${colKg}${linha}`, kg, 'celula').por(`${colPct}${linha}`, `${pct * 100}%`, 'celula');
    });
  }

  aba.por('B17', 'Recomendações', 'cabecalho');
  aba.mesclar('B18:F30', 'textoLivre').por('B18', p.recomendacoes);

  aba.mesclar('R29:W29', 'titulo').por('R29', 'Escala de RPE');
  ESCALA_RPE_PLANILHA.forEach(([nota, descricao], i) => {
    const linha = 30 + i;
    aba.por(`Q${linha}`, nota, 'rpeNota');
    aba.mesclar(`R${linha}:W${linha}`, 'rpeDescricao').por(`R${linha}`, descricao);
  });
  // No modelo do Miguel, só os dados do treinador e do aluno, os kg da tabela e as recomendações.
  const kg = tabela.flatMap(([col]) => PERCENTUAIS.map((_, i) => `${col}${3 + i}`));
  return aba
    .usarModelo(NOME_ABA_INFORMACOES, [
      ...['F3', 'F4', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', 'F13', 'F14', 'B18'],
      ...kg,
    ])
    .pronta();
}

function abaCompeticao(p: PlanilhaExportacao): AbaExportacao {
  const aba = new Aba(NOME_ABA_COMPETICAO, { A: 2.4, B: 20, C: 14, E: 16, L: 14, M: 14 });
  aba.mesclar('C2:G2', 'titulo').por('C2', TITULO);
  aba.por('C3', 'Treinador:', 'rotulo').mesclar('E3:G3', 'valor').por('E3', p.treinador);
  aba.mesclar('C6:G6', 'titulo').por('C6', 'Informações do aluno:');
  aba.por('C7', 'Nome:', 'rotulo').mesclar('E7:G7', 'valor').por('E7', p.aluno.nome);
  aba.por('C8', 'Categoria:', 'rotulo').mesclar('E8:G8', 'valor').por('E8', p.aluno.categoria);
  aba.mesclar('L2:P2', 'titulo').por('L2', 'Resultados do evento:');
  ['Movimento', 'Agachamento', 'Supino', 'L. Terra', 'Total'].forEach((t, i) =>
    aba.por(`${letraColuna(12 + i)}3`, t, 'cabecalho'),
  );
  ['1º', '2º', '3º'].forEach((t, i) => {
    aba.por(`L${4 + i}`, t, 'rotulo').pintar(`M${4 + i}:P${4 + i}`, 'celula');
  });
  aba.mesclar('M8:P8', 'titulo').por('M8', 'Objetivos para o evento');
  // No modelo, E9:E11 alimentam as fórmulas das pedidas (kg do E1RM).
  aba.por('E9', p.e1rm.agachamento?.cargaKg).por('E10', p.e1rm.supino?.cargaKg);
  aba.por('E11', p.e1rm.terra?.cargaKg);
  return aba
    .usarModelo(NOME_ABA_COMPETICAO, ['E3', 'E4', 'E7', 'E8', 'E9', 'E10', 'E11', 'E12', 'E13'])
    .pronta();
}

// ---------------------------------------------------------------------------

export function exportarPlanilhaV2(p: PlanilhaExportacao): LivroExportacao {
  if (p.semanas.length === 0) throw new Error('Escolha pelo menos uma semana para exportar.');
  const avisos: string[] = [];
  const semanas = [...p.semanas].sort((a, b) => a.numero - b.numero);
  return {
    abas: [...semanas.map((s) => abaSemanal(p, s, avisos)), abaInformacoes(p), abaCompeticao(p)],
    avisos,
  };
}

/** "Aluno Demo", [1, 2, 3] → "aluno-demo_semanas-1-3.xlsx"; [2, 5] → "…_semanas-2-5.xlsx". */
export function nomeArquivoExportacao(nomeAluno: string, numeros: readonly number[]): string {
  const slug =
    nomeAluno
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'aluno';
  const ordenados = [...numeros].sort((a, b) => a - b);
  const faixa =
    ordenados.length === 1
      ? `semana-${ordenados[0]}`
      : `semanas-${ordenados[0]}-${ordenados[ordenados.length - 1]}`;
  return `${slug}_${faixa}.xlsx`;
}
