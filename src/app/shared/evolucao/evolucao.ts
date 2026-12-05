import { Levantamento } from '@shared/types/treino';
import { formatarNumero } from '@shared/utils/cargas';
import { dataCurta } from '@shared/utils/datas';
import { METODO_E1RM } from '@shared/utils/e1rm';
import { MarcaE1rm, OrigemMarca, RegistroExercicio } from './evolucao.types';
import { e1rmDoRegistro, textoSerie } from './historico';

export const NOMES_LEVANTAMENTO: Readonly<Record<Levantamento, string>> = {
  agachamento: 'Agachamento',
  supino: 'Supino',
  terra: 'Terra',
};

export const LEVANTAMENTOS: readonly Levantamento[] = ['agachamento', 'supino', 'terra'];

export const ROTULOS_ORIGEM: Readonly<Record<OrigemMarca, string>> = {
  manual: 'Informado pelo treinador',
  cabecalho: 'Planilha (cabeçalho)',
  calculado: 'Calculado',
  treino: 'Treino',
  competicao: 'Competição',
};

/** Prioridade no mesmo dia: o que o treinador digitou no painel vence o resto. */
const PRIORIDADE: Readonly<Record<OrigemMarca, number>> = {
  manual: 4,
  competicao: 3,
  cabecalho: 2,
  treino: 1,
  calculado: 0,
};

export interface PontoTreinador {
  readonly data: string;
  readonly e1rmKg: number;
  readonly marca: MarcaE1rm;
}

export interface PontoEstimado {
  readonly data: string;
  readonly e1rmKg: number;
  /** "145 × 5 · RPE 8 · Semana 3, Dia 1" */
  readonly detalhe: string;
}

/**
 * E1RM informado pelo treinador (painel ou cabeçalho da planilha), um por dia,
 * do mais antigo ao mais novo. Marcas "calculado" ficam de fora: o cálculo é do front.
 */
export function pontosDoTreinador(
  marcas: readonly MarcaE1rm[],
  lev: Levantamento,
): PontoTreinador[] {
  const porDia = new Map<string, MarcaE1rm>();
  for (const m of marcas) {
    if (m.levantamento !== lev || m.origem === 'calculado') continue;
    const atual = porDia.get(m.data);
    if (!atual || PRIORIDADE[m.origem] > PRIORIDADE[atual.origem]) porDia.set(m.data, m);
  }
  return [...porDia.values()]
    .sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0))
    .map((marca) => ({ data: marca.data, e1rmKg: marca.e1rmKg, marca }));
}

/**
 * E1RM estimado das séries do exercício marcado como levantamento base no catálogo:
 * o maior do dia, do mais antigo ao mais novo. Só referência.
 */
export function pontosEstimados(
  registros: readonly RegistroExercicio[],
  lev: Levantamento,
): PontoEstimado[] {
  const porDia = new Map<string, PontoEstimado>();
  for (const r of registros) {
    if (r.grupo.levantamentoBase !== lev || r.data === null) continue;
    const est = e1rmDoRegistro(r);
    if (!est) continue;
    const atual = porDia.get(r.data);
    if (!atual || est.e1rmKg > atual.e1rmKg) {
      porDia.set(r.data, {
        data: r.data,
        e1rmKg: est.e1rmKg,
        detalhe: `${textoSerie(est.serie)} · RPE ${formatarNumero(est.rpe)} · Semana ${r.semanaNumero}, Dia ${r.diaNumero}`,
      });
    }
  }
  return [...porDia.values()].sort((a, b) => (a.data < b.data ? -1 : 1));
}

export interface E1rmAtual {
  readonly e1rmKg: number;
  readonly data: string;
  /** treinador = informado (vale); estimado = só referência, quando o treinador não informou. */
  readonly fonte: 'treinador' | 'estimado';
  readonly origem: OrigemMarca | null;
}

/** O E1RM que vale hoje: o último informado pelo treinador; sem nenhum, o último estimado. */
export function e1rmAtual(
  treinador: readonly PontoTreinador[],
  estimados: readonly PontoEstimado[],
): E1rmAtual | null {
  const t = treinador.at(-1);
  if (t) return { e1rmKg: t.e1rmKg, data: t.data, fonte: 'treinador', origem: t.marca.origem };
  const e = estimados.at(-1);
  return e ? { e1rmKg: e.e1rmKg, data: e.data, fonte: 'estimado', origem: null } : null;
}

const kg = (v: number) => `${formatarNumero(v)} kg`;

/** Resumo em texto acima do gráfico (acessível sem ver o gráfico). */
export function resumoEvolucao(
  lev: Levantamento,
  treinador: readonly PontoTreinador[],
  estimados: readonly PontoEstimado[],
): string[] {
  const nome = NOMES_LEVANTAMENTO[lev];
  const linhas: string[] = [];
  const atual = e1rmAtual(treinador, estimados);
  if (!atual) return [`Ainda não há E1RM de ${nome.toLowerCase()} neste período.`];

  if (atual.fonte === 'treinador') {
    const origem = atual.origem === 'manual' ? 'informado pelo treinador' : 'da planilha';
    linhas.push(
      `E1RM atual de ${nome.toLowerCase()}: ${kg(atual.e1rmKg)} (${origem} em ${dataCurta(atual.data)}).`,
    );
    const primeiro = treinador[0];
    if (treinador.length > 1 && primeiro.e1rmKg !== atual.e1rmKg) {
      const dif = atual.e1rmKg - primeiro.e1rmKg;
      linhas.push(`${dif > 0 ? '+' : '−'}${kg(Math.abs(dif))} desde ${dataCurta(primeiro.data)}.`);
    }
  } else {
    linhas.push(`O treinador ainda não informou o E1RM de ${nome.toLowerCase()} neste período.`);
  }

  if (estimados.length) {
    const melhor = estimados.reduce((a, b) => (b.e1rmKg > a.e1rmKg ? b : a));
    linhas.push(
      `Maior estimado pelas séries: ${kg(melhor.e1rmKg)} em ${dataCurta(melhor.data)} (${melhor.detalhe}). Referência pela ${METODO_E1RM}.`,
    );
  }
  return linhas;
}
