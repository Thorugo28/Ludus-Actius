import { Levantamento } from '@shared/types/treino';
import { normalizarNomeExercicio } from '@shared/utils/nome-exercicio';

/** Catálogo de exercícios (etapa 6): junta nomes da planilha que são o mesmo exercício. */

/** Um nome como aparece nas prescrições (já sem diferenças triviais). */
export interface NomeUsado {
  readonly nomeNormalizado: string;
  /** Grafia mais comum na planilha. */
  readonly nome: string;
  readonly ocorrencias: number;
  readonly alunos: number;
  /** 'AAAA-MM-DD' */
  readonly ultimoUso: string | null;
}

/** Um grupo do histórico: item do catálogo (id) ou um nome solto (id nulo). */
export interface ItemCatalogo {
  readonly id: string | null;
  readonly nome: string;
  readonly nomeNormalizado: string;
  readonly levantamentoBase: Levantamento | null;
  /** Nomes que contam como este exercício (o principal primeiro). */
  readonly nomes: readonly NomeUsado[];
  readonly ocorrencias: number;
}

export interface LinhaExercicioCatalogo {
  id: string;
  nome: string;
  nome_normalizado: string;
  apelidos: string[];
  levantamento_base: string | null;
}

export interface LinhaNomeUsado {
  nome_normalizado: string | null;
  nome: string | null;
  exercicio_id: string | null;
  ocorrencias: number | null;
  alunos: number | null;
  ultimo_uso: string | null;
}

const LEVANTAMENTOS = ['agachamento', 'supino', 'terra'];

/**
 * Junta o catálogo com os nomes usados: cada item traz seus nomes (com quantas vezes
 * aparecem) e cada nome fora do catálogo vira um item solto. Mais usados primeiro.
 */
export function montarCatalogo(
  exercicios: readonly LinhaExercicioCatalogo[],
  usados: readonly LinhaNomeUsado[],
): ItemCatalogo[] {
  const porNome = new Map<string, NomeUsado>();
  for (const u of usados) {
    if (!u.nome_normalizado) continue;
    porNome.set(u.nome_normalizado, {
      nomeNormalizado: u.nome_normalizado,
      nome: u.nome ?? u.nome_normalizado,
      ocorrencias: u.ocorrencias ?? 0,
      alunos: u.alunos ?? 0,
      ultimoUso: u.ultimo_uso,
    });
  }
  const usadoOuVazio = (n: string, grafia: string): NomeUsado =>
    porNome.get(n) ?? {
      nomeNormalizado: n,
      nome: grafia,
      ocorrencias: 0,
      alunos: 0,
      ultimoUso: null,
    };

  const vistos = new Set<string>();
  const itens: ItemCatalogo[] = exercicios.map((e) => {
    const nomes = [
      usadoOuVazio(e.nome_normalizado, e.nome),
      ...e.apelidos.map((a) => usadoOuVazio(a, a)),
    ];
    nomes.forEach((n) => vistos.add(n.nomeNormalizado));
    return {
      id: e.id,
      nome: e.nome,
      nomeNormalizado: e.nome_normalizado,
      levantamentoBase: LEVANTAMENTOS.includes(e.levantamento_base ?? '')
        ? (e.levantamento_base as Levantamento)
        : null,
      nomes,
      ocorrencias: nomes.reduce((t, n) => t + n.ocorrencias, 0),
    };
  });
  for (const n of porNome.values()) {
    if (vistos.has(n.nomeNormalizado)) continue;
    itens.push({
      id: null,
      nome: n.nome,
      nomeNormalizado: n.nomeNormalizado,
      levantamentoBase: null,
      nomes: [n],
      ocorrencias: n.ocorrencias,
    });
  }
  return itens.sort(
    (a, b) => b.ocorrencias - a.ocorrencias || a.nome.localeCompare(b.nome, 'pt-BR'),
  );
}

/** Busca por qualquer um dos nomes, sem diferenciar acento e maiúsculas. */
export function filtrarCatalogo(itens: readonly ItemCatalogo[], busca: string): ItemCatalogo[] {
  const termo = normalizarNomeExercicio(busca);
  if (!termo) return [...itens];
  return itens.filter(
    (i) =>
      i.nomeNormalizado.includes(termo) || i.nomes.some((n) => n.nomeNormalizado.includes(termo)),
  );
}
