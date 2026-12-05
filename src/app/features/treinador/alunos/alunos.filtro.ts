import { normalizar } from '@features/planilha/celulas';
import { AlunoPainel, situacaoDo } from '../data/painel.types';

export const STATUS_FILTRO = ['ativos', 'pendentes', 'desativados', 'todos'] as const;
export type StatusFiltro = (typeof STATUS_FILTRO)[number];

export interface FiltroAlunos {
  readonly busca: string;
  readonly status: StatusFiltro;
}

/**
 * Filtro da lista (puro). "ativos" inclui convites pendentes (ainda não entraram),
 * porque o treinador acompanha os dois; "pendentes" mostra só os convites.
 * Busca por nome, e-mail ou categoria, sem acento e sem maiúsculas.
 * Ordem: ativos com alerta primeiro (incômodo, depois semanas sem feedback), depois nome.
 */
export function filtrarAlunos(alunos: readonly AlunoPainel[], f: FiltroAlunos): AlunoPainel[] {
  const termo = normalizar(f.busca);
  return alunos
    .filter((a) => {
      const s = situacaoDo(a);
      if (f.status === 'ativos' && s === 'desativado') return false;
      if (f.status === 'pendentes' && s !== 'pendente') return false;
      if (f.status === 'desativados' && s !== 'desativado') return false;
      if (!termo) return true;
      return [a.nome, a.email, a.categoria ?? ''].some((t) => normalizar(t).includes(termo));
    })
    .sort(
      (a, b) =>
        Number(b.ativo) - Number(a.ativo) ||
        Number(!!b.ultimoIncomodo) - Number(!!a.ultimoIncomodo) ||
        b.semanasSemFeedback - a.semanasSemFeedback ||
        a.nome.localeCompare(b.nome, 'pt-BR'),
    );
}
