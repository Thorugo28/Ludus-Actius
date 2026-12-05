import { Grade, endereco, normalizar, texto } from '../celulas';
import {
  AvisoPlanilha,
  CabecalhoLido,
  DiaLido,
  ErroPlanilha,
  ExercicioLido,
  FeedbackLido,
  Levantamento,
  MarcaLida,
  NivelAviso,
  PlanilhaBruta,
  PlanilhaLida,
  SemanaLida,
  SerieLida,
} from '../planilha.types';
import {
  MapaColunas,
  conferirTitulo,
  indiceDoDia,
  mapearColunas,
  semSeriesExtras,
} from './assinatura-v2';
import {
  lerCarga,
  lerData,
  lerE1rm,
  lerNota,
  lerRepsFeitas,
  lerReps,
  lerRpe,
  lerSeries,
  lerSimNao,
} from './interpretadores';

/**
 * Importador do template "Planilha de treinamento v2" (especificação, importação).
 * Recebe a planilha já lida (`PlanilhaBruta`) e devolve o que foi entendido, com avisos.
 * Nunca grava nada: quem grava é a RPC `aplicar_importacao`, depois da prévia.
 *
 * Tudo é localizado por rótulo ("Segunda", "Exercícios", "Satisfação geral…"),
 * porque cada dia tem um número diferente de exercícios.
 */

const ROTULOS_DIA = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

type TipoAba = 'semanal' | 'informacoes' | 'competicao';

function tipoDaAba(nome: string): TipoAba {
  const n = normalizar(nome);
  if (n.startsWith('informac')) return 'informacoes';
  if (n.startsWith('planos de competic') || n.startsWith('plano de competic')) return 'competicao';
  return 'semanal';
}

class Avisos {
  readonly lista: AvisoPlanilha[] = [];

  add(aba: string, celula: string | null, mensagem: string, nivel: NivelAviso = 'aviso'): void {
    this.lista.push({ aba, celula, mensagem, nivel });
  }
}

export function importarPlanilhaV2(planilha: PlanilhaBruta): PlanilhaLida {
  const avisos = new Avisos();
  const semanais = planilha.abas.filter((a) => tipoDaAba(a.nome) === 'semanal');
  if (semanais.length === 0) {
    throw new ErroPlanilha('nenhuma aba semanal encontrada (ex.: "Planilha 1").');
  }

  const semanas = semanais.map((aba, i) => lerSemana(new Grade(aba), i + 1, avisos));
  conferirNumerosRepetidos(semanas);

  const informacoes = planilha.abas.find((a) => tipoDaAba(a.nome) === 'informacoes');
  const competicao = planilha.abas.filter((a) => tipoDaAba(a.nome) === 'competicao');

  return {
    versaoTemplate: 'v2',
    arquivo: planilha.arquivo,
    semanas: [...semanas].sort((a, b) => a.numero - b.numero),
    recomendacoes: informacoes ? lerRecomendacoes(new Grade(informacoes)) : null,
    abasIgnoradas: competicao.map((a) => a.nome),
    avisos: avisos.lista,
  };
}

// ---------------------------------------------------------------------------
// Semana
// ---------------------------------------------------------------------------

/** "Planilha 3" → 3; "Planilha Semana 0" → 0. Sem número: a posição da aba. */
function numeroDaSemana(nome: string, posicao: number, avisos: Avisos): number {
  const m = /(\d+)\s*$/.exec(nome.trim());
  if (m) return Number(m[1]);
  avisos.add(
    nome,
    null,
    `O nome da aba não termina com o número da semana; usei a posição dela (semana ${posicao}).`,
    'info',
  );
  return posicao;
}

function conferirNumerosRepetidos(semanas: readonly SemanaLida[]): void {
  const vistos = new Map<number, string>();
  for (const s of semanas) {
    const outra = vistos.get(s.numero);
    if (outra !== undefined) {
      throw new ErroPlanilha(
        `as abas "${outra}" e "${s.aba}" têm o mesmo número de semana (${s.numero}). Renomeie uma delas.`,
      );
    }
    vistos.set(s.numero, s.aba);
  }
}

function lerSemana(grade: Grade, posicao: number, avisos: Avisos): SemanaLida {
  conferirTitulo(grade);
  const cabecalho = lerCabecalho(grade, avisos);
  const blocos = localizarBlocos(grade);
  if (blocos.length === 0) {
    throw new ErroPlanilha(
      'nenhum dia (Segunda…Domingo) encontrado na coluna B.',
      grade.nome,
      'B15',
    );
  }
  const dias = blocos.map((b, i) =>
    lerDia(grade, b, blocos[i + 1]?.linha ?? grade.ultimaLinha + 1, avisos),
  );
  return {
    aba: grade.nome,
    numero: numeroDaSemana(grade.nome, posicao, avisos),
    cabecalho,
    dias,
    temConteudo: dias.some((d) => d.exercicios.length > 0),
  };
}

// ---------------------------------------------------------------------------
// Cabeçalho (linhas 2 a 13): rótulo numa coluna, valor duas colunas à direita (C → E)
// ---------------------------------------------------------------------------

const FIM_DO_CABECALHO = 13;

function valorDoRotulo(grade: Grade, teste: (rotulo: string) => boolean) {
  const achado = grade.procurar(teste, { linhaAte: FIM_DO_CABECALHO });
  if (!achado) return { valor: undefined, celula: null };
  // O valor fica na primeira célula preenchida à direita do rótulo (na v2, E).
  for (let c = achado.coluna + 1; c <= achado.coluna + 4; c++) {
    const v = grade.valor(c, achado.linha);
    if (v !== undefined) return { valor: v, celula: endereco(c, achado.linha) };
  }
  return { valor: undefined, celula: endereco(achado.coluna + 2, achado.linha) };
}

const ROTULOS_E1RM: Record<Levantamento, (r: string) => boolean> = {
  agachamento: (r) => r.startsWith('e1rm agach'),
  supino: (r) => r.startsWith('e1rm supino'),
  terra: (r) => r.startsWith('e1rm') && r.includes('terra'),
};

function lerCabecalho(grade: Grade, avisos: Avisos): CabecalhoLido {
  const e1rm: Partial<Record<Levantamento, MarcaLida>> = {};
  for (const lev of Object.keys(ROTULOS_E1RM) as Levantamento[]) {
    const { valor, celula } = valorDoRotulo(grade, ROTULOS_E1RM[lev]);
    if (valor === undefined) continue;
    const marca = lerE1rm(valor);
    if (marca) e1rm[lev] = marca;
    else
      avisos.add(
        grade.nome,
        celula,
        `E1RM "${texto(valor)}" não reconhecido (use 205x1); ignorado.`,
      );
  }

  // "Objetivos do ciclo:" fica em J2; o texto, na faixa mesclada logo abaixo (J3).
  const objetivos = grade.procurar((r) => r.startsWith('objetivos do ciclo'), {
    linhaAte: FIM_DO_CABECALHO,
  });

  return {
    nomeAluno: texto(valorDoRotulo(grade, (r) => r === 'nome:' || r === 'nome').valor),
    categoria: texto(valorDoRotulo(grade, (r) => r.startsWith('categoria')).valor),
    e1rm,
    data: lerData(valorDoRotulo(grade, (r) => r === 'data:' || r === 'data').valor),
    periodo: texto(valorDoRotulo(grade, (r) => r.startsWith('periodo')).valor),
    objetivosCiclo: objetivos ? texto(grade.valor(objetivos.coluna, objetivos.linha + 1)) : null,
  };
}

// ---------------------------------------------------------------------------
// Blocos de dia
// ---------------------------------------------------------------------------

interface Bloco {
  readonly indice: number; // 0 = Segunda
  readonly linha: number; // L
}

const COLUNA_B = 2;

function localizarBlocos(grade: Grade): Bloco[] {
  const blocos: Bloco[] = [];
  for (let linha = FIM_DO_CABECALHO + 1; linha <= grade.ultimaLinha; linha++) {
    const indice = indiceDoDia(normalizar(grade.valor(COLUNA_B, linha)));
    if (indice >= 0) blocos.push({ indice, linha });
  }
  return blocos;
}

function ehLinhaDeFeedback(rotulo: string): boolean {
  return rotulo.startsWith('satisfacao geral');
}

function lerDia(grade: Grade, bloco: Bloco, proximoBloco: number, avisos: Avisos): DiaLido {
  const { linha: L } = bloco;
  const linhaCabecalho = L + 1;
  if (normalizar(grade.valor(COLUNA_B, linhaCabecalho)) !== 'exercicios') {
    throw new ErroPlanilha(
      `esperava "Exercícios" logo abaixo de "${ROTULOS_DIA[bloco.indice]}".`,
      grade.nome,
      endereco(COLUNA_B, linhaCabecalho),
    );
  }
  const colunas = mapearColunas(grade, linhaCabecalho);

  let linhaFeedback: number | null = null;
  for (let l = L + 2; l < proximoBloco; l++) {
    if (ehLinhaDeFeedback(normalizar(grade.valor(COLUNA_B, l)))) {
      linhaFeedback = l;
      break;
    }
  }
  if (linhaFeedback === null) {
    avisos.add(
      grade.nome,
      endereco(COLUNA_B, L),
      `${ROTULOS_DIA[bloco.indice]}: linha "Satisfação geral…" não encontrada; sem feedback deste dia.`,
    );
  }

  const fimExercicios = (linhaFeedback ?? proximoBloco) - 1;
  const linhas = lerLinhasDeExercicio(grade, L + 2, fimExercicios, colunas, avisos);
  const soDescanso = linhas.length > 0 && linhas.every((e) => normalizar(e.nome) === 'descanso');
  let exercicios = linhas.filter((e) => normalizar(e.nome) !== 'descanso');
  if (!soDescanso && exercicios.length < linhas.length) {
    avisos.add(
      grade.nome,
      endereco(COLUNA_B, L),
      `${ROTULOS_DIA[bloco.indice]}: linhas "DESCANSO" no meio de exercícios foram ignoradas.`,
      'info',
    );
  }
  exercicios = exercicios.map((e, i) => ({ ...e, posicao: i + 1 }));

  const textoAbaixoDe = (rotulo: string) => {
    const achado = grade.procurar((r) => r === rotulo, { linhaDe: L, linhaAte: L });
    return achado ? texto(grade.valor(achado.coluna, L + 1)) : null;
  };

  return {
    numero: bloco.indice + 1,
    rotulo: ROTULOS_DIA[bloco.indice],
    linha: L,
    descanso: exercicios.length === 0,
    comentarioTreinador: semSeriesExtras(textoAbaixoDe('comentarios')),
    exercicios,
    feedback: linhaFeedback
      ? lerFeedback(grade, linhaFeedback, textoAbaixoDe('feedback do aluno'))
      : null,
  };
}

function lerLinhasDeExercicio(
  grade: Grade,
  de: number,
  ate: number,
  colunas: MapaColunas,
  avisos: Avisos,
): ExercicioLido[] {
  const { campos } = colunas;
  const lidos: ExercicioLido[] = [];
  for (let linha = de; linha <= ate; linha++) {
    if (ehSubcabecalho(grade, linha, colunas)) continue;
    const nome = texto(grade.valor(campos.exercicios as number, linha));
    if (nome === null) {
      const temOutroValor = grade
        .colunasDaLinha(linha)
        .some((c) => c > COLUNA_B && c <= ultimaColunaDoBloco(colunas));
      if (temOutroValor) {
        avisos.add(
          grade.nome,
          endereco(COLUNA_B, linha),
          'Linha com valores mas sem nome de exercício; ignorada.',
        );
      }
      continue;
    }
    lidos.push(lerExercicio(grade, linha, nome, colunas, avisos));
  }
  return lidos;
}

/** Linha "Peso / nº Reps" logo abaixo do cabeçalho do dia. */
function ehSubcabecalho(grade: Grade, linha: number, { series }: MapaColunas): boolean {
  return normalizar(grade.valor(series[0].coluna, linha)) === 'peso';
}

function ultimaColunaDoBloco({ campos, series }: MapaColunas): number {
  return Math.max(...Object.values(campos), ...series.map((s) => s.coluna + 1));
}

function lerExercicio(
  grade: Grade,
  linha: number,
  nome: string,
  { campos, series: colunasSerie }: MapaColunas,
  avisos: Avisos,
): ExercicioLido {
  const valor = (coluna: number | undefined) =>
    coluna === undefined ? undefined : grade.valor(coluna, linha);
  const avisar = (coluna: number | undefined, mensagem: string | undefined) => {
    if (mensagem && coluna !== undefined)
      avisos.add(grade.nome, endereco(coluna, linha), `${nome}: ${mensagem}`, 'info');
  };

  const series = lerSeries(valor(campos.series));
  let reps = lerReps(valor(campos.repeticoes));
  avisar(campos.repeticoes, reps.aviso);
  if (reps.min === null && reps.texto === null && series.reps) reps = series.reps;

  const rpe = lerRpe(valor(campos.rpe));
  avisar(campos.rpe, rpe.aviso);
  const carga = lerCarga(valor(campos.peso));

  const realizadas: SerieLida[] = [];
  for (const { numero, coluna } of colunasSerie) {
    const peso = lerCarga(grade.valor(coluna, linha));
    const feitas = lerRepsFeitas(grade.valor(coluna + 1, linha));
    if (feitas.invalido) {
      avisar(
        coluna + 1,
        `repetições "${feitas.invalido}" na série ${numero} não são um número; ignoradas.`,
      );
    }
    if (peso.kg === null && peso.texto === null && feitas.reps === null) continue;
    realizadas.push({ numero, cargaKg: peso.kg, cargaTexto: peso.texto, reps: feitas.reps });
  }

  return {
    posicao: 0, // definida depois de tirar as linhas DESCANSO
    linha,
    nome,
    seriesQtd: series.qtd,
    seriesTexto: series.texto,
    repsMin: reps.min,
    repsMax: reps.max,
    repsTexto: reps.texto,
    cargaKg: carga.kg,
    cargaTexto: carga.texto,
    rpeMin: rpe.min,
    rpeMax: rpe.max,
    equipamento: texto(valor(campos.equipamento)),
    videoUrl: texto(valor(campos.video)),
    intervaloTexto: texto(valor(campos['tempo de intervalo'])),
    series: realizadas,
  };
}

// ---------------------------------------------------------------------------
// Feedback: cada pergunta é um rótulo e o valor é a próxima célula preenchida à direita
// ---------------------------------------------------------------------------

function lerFeedback(grade: Grade, linha: number, textoAluno: string | null): FeedbackLido | null {
  const colunas = grade.colunasDaLinha(linha);
  const respostaDe = (teste: (rotulo: string) => boolean) => {
    const i = colunas.findIndex((c) => teste(normalizar(grade.valor(c, linha))));
    if (i < 0) return undefined;
    const proxima = colunas[i + 1];
    if (proxima === undefined) return undefined;
    const v = grade.valor(proxima, linha);
    // Se a próxima célula é outro rótulo, a resposta está em branco.
    return ehRotuloDeFeedback(normalizar(v)) ? undefined : v;
  };

  const feedback: FeedbackLido = {
    satisfacao: lerNota(respostaDe(ehLinhaDeFeedback)),
    dificuldade: lerNota(respostaDe((r) => r.startsWith('grau de dificuldade'))),
    incomodo: lerSimNao(respostaDe((r) => r.startsWith('sentiu algum incomodo'))),
    ritmoOk: lerSimNao(respostaDe((r) => r.startsWith('a dinamica'))),
    texto: textoAluno ?? '',
  };
  const vazio =
    feedback.satisfacao === null &&
    feedback.dificuldade === null &&
    feedback.incomodo === null &&
    feedback.ritmoOk === null &&
    feedback.texto === '';
  return vazio ? null : feedback;
}

function ehRotuloDeFeedback(r: string): boolean {
  return (
    ehLinhaDeFeedback(r) ||
    r.startsWith('grau de dificuldade') ||
    r.startsWith('sentiu algum incomodo') ||
    r.startsWith('a dinamica')
  );
}

// ---------------------------------------------------------------------------
// Informações Relevantes: só o texto de "Recomendações" (o resto é conteúdo fixo do portal)
// ---------------------------------------------------------------------------

function lerRecomendacoes(grade: Grade): string | null {
  const rotulo = grade.procurar((r) => r === 'recomendacoes');
  if (!rotulo) return null;
  for (let l = rotulo.linha + 1; l <= rotulo.linha + 3; l++) {
    const t = texto(grade.valor(rotulo.coluna, l));
    if (t) return t.replace(/\r\n/g, '\n');
  }
  return null;
}
