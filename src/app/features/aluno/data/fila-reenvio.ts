import { Injectable, computed, signal } from '@angular/core';
import { AlteracaoExercicio, DiaDeTreino, SerieRealizada } from '@shared/types/treino';
import { aplicarExercicio, aplicarSerie, removerSerie } from './treino.utils';

/** Chave do localStorage da fila (sobrevive a recarregar a página na academia). */
export const CHAVE_FILA = 'la.aluno.fila';

interface Base {
  readonly chave: string;
  readonly diaId: string;
  readonly exercicioId: string;
  /** Muda a cada nova operação na mesma chave; evita retirar uma operação mais nova. */
  readonly versao: number;
}

export type OperacaoPendente =
  | (Base & { readonly tipo: 'serie'; readonly serie: SerieRealizada })
  | (Base & { readonly tipo: 'remover-serie'; readonly numero: number })
  | (Base & { readonly tipo: 'exercicio'; readonly alteracao: AlteracaoExercicio });

type SemVersao<T> = T extends unknown ? Omit<T, 'versao' | 'chave'> : never;
export type NovaOperacao = SemVersao<OperacaoPendente>;

export function chaveDaSerie(exercicioId: string, numero: number): string {
  return `serie:${exercicioId}:${numero}`;
}

export function chaveDoExercicio(exercicioId: string): string {
  return `exercicio:${exercicioId}`;
}

function chaveDe(op: NovaOperacao): string {
  switch (op.tipo) {
    case 'serie':
      return chaveDaSerie(op.exercicioId, op.serie.numero);
    case 'remover-serie':
      return chaveDaSerie(op.exercicioId, op.numero);
    case 'exercicio':
      return chaveDoExercicio(op.exercicioId);
  }
}

/**
 * Fila de escritas ainda não confirmadas pelo servidor (04-fluxos §2).
 * Uma operação por chave: a mais nova substitui a anterior.
 * Fica em memória + localStorage. Offline completo (PWA) fica para depois do MVP.
 */
@Injectable({ providedIn: 'root' })
export class FilaReenvio {
  private readonly _ops = signal<Record<string, OperacaoPendente>>(lerFila());
  private contador = Date.now();

  readonly operacoes = computed(() => Object.values(this._ops()));
  readonly tamanho = computed(() => this.operacoes().length);

  colocar(nova: NovaOperacao): OperacaoPendente {
    const op = { ...nova, chave: chaveDe(nova), versao: ++this.contador } as OperacaoPendente;
    this._ops.update((ops) => ({ ...ops, [op.chave]: op }));
    this.persistir();
    return op;
  }

  obter(chave: string): OperacaoPendente | null {
    return this._ops()[chave] ?? null;
  }

  /** Retira a operação só se ninguém colocou uma mais nova na mesma chave. */
  retirar(op: OperacaoPendente): void {
    if (this._ops()[op.chave]?.versao !== op.versao) return;
    this._ops.update((ops) => {
      const resto = { ...ops };
      delete resto[op.chave];
      return resto;
    });
    this.persistir();
  }

  doDia(diaId: string): OperacaoPendente[] {
    return this.operacoes().filter((op) => op.diaId === diaId);
  }

  /** Reaplica no dia vindo do servidor o que ainda não foi enviado. */
  aplicarPendentes(dia: DiaDeTreino): DiaDeTreino {
    return this.doDia(dia.id).reduce((d, op) => {
      switch (op.tipo) {
        case 'serie':
          return aplicarSerie(d, op.exercicioId, op.serie.numero, op.serie);
        case 'remover-serie':
          return removerSerie(d, op.exercicioId, op.numero);
        case 'exercicio':
          return aplicarExercicio(d, op.exercicioId, op.alteracao);
      }
    }, dia);
  }

  private persistir(): void {
    try {
      const ops = this._ops();
      if (Object.keys(ops).length === 0) globalThis.localStorage?.removeItem(CHAVE_FILA);
      else globalThis.localStorage?.setItem(CHAVE_FILA, JSON.stringify(ops));
    } catch {
      // sem storage: a fila fica só em memória
    }
  }
}

function lerFila(): Record<string, OperacaoPendente> {
  try {
    const salvo = globalThis.localStorage?.getItem(CHAVE_FILA);
    const ops: unknown = salvo ? JSON.parse(salvo) : null;
    return ops && typeof ops === 'object' ? (ops as Record<string, OperacaoPendente>) : {};
  } catch {
    return {};
  }
}
