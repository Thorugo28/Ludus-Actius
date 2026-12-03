import { computed, signal } from '@angular/core';
import { AppError } from '../errors/app-error';
import { ErrorAdapter } from '../errors/error-adapter';

export interface State<T> {
  data: T | null;
  error: AppError | null;
  isLoading: boolean;
  lastUpdated: number | null;
}

const ESTADO_INICIAL = { data: null, error: null, isLoading: false, lastUpdated: null };

/**
 * Estado de tela/agregado em signals (01-arquitetura §4.2).
 * Herde ou componha: `class AlunosState extends StateBase<Aluno[]> {}`.
 */
export class StateBase<T> {
  private readonly _state = signal<State<T>>({ ...ESTADO_INICIAL });
  private execucao = 0;

  readonly state = this._state.asReadonly();
  readonly data = computed(() => this._state().data);
  readonly isLoading = computed(() => this._state().isLoading);
  readonly error = computed(() => this._state().error);
  readonly lastUpdated = computed(() => this._state().lastUpdated);
  readonly temDados = computed(() => this._state().data !== null);

  /**
   * Executa o carregamento: loading → data | error.
   * Se outra execução começar antes desta terminar, o resultado antigo é descartado.
   */
  async run(loader: () => Promise<T>): Promise<void> {
    const id = ++this.execucao;
    this._state.update((s) => ({ ...s, isLoading: true, error: null }));
    try {
      const data = await loader();
      if (id !== this.execucao) return;
      this._state.set({ data, error: null, isLoading: false, lastUpdated: Date.now() });
    } catch (erro) {
      if (id !== this.execucao) return;
      this._state.update((s) => ({ ...s, isLoading: false, error: ErrorAdapter.adapt(erro) }));
    }
  }

  /** Atualização otimista. Não faz nada se ainda não há dados. */
  patch(fn: (atual: T) => T): void {
    this._state.update((s) =>
      s.data === null ? s : { ...s, data: fn(s.data), lastUpdated: Date.now() },
    );
  }

  /** Substitui os dados (ex.: desfazer uma atualização otimista). */
  setData(data: T | null): void {
    this._state.update((s) => ({ ...s, data, lastUpdated: Date.now() }));
  }

  setError(erro: unknown): void {
    this._state.update((s) => ({ ...s, isLoading: false, error: ErrorAdapter.adapt(erro) }));
  }

  reset(): void {
    this.execucao++;
    this._state.set({ ...ESTADO_INICIAL });
  }
}
