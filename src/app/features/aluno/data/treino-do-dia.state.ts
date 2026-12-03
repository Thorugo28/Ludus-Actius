import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { ErrorAdapter } from '@core/errors/error-adapter';
import { ToastService } from '@core/overlay/toast.service';
import { StateBase } from '@core/state/state-base';
import { AlteracaoExercicio, AlteracaoSerie, DiaDeTreino } from '@shared/types/treino';
import { FilaReenvio, NovaOperacao, OperacaoPendente } from './fila-reenvio';
import { FeedbackParaEnviar, RegistroRepository } from './registro.repository';
import { SemanaState } from './semana.state';
import { TreinoRepository } from './treino.repository';
import {
  aplicarExercicio,
  aplicarSerie,
  encontrarSerie,
  removerSerie,
  resumoDoDia,
  seriesParaExibir,
} from './treino.utils';

/** Estado do autosave de cada série/exercício. */
export type StatusSync = 'salvando' | 'salvo' | 'pendente';

/** Espera depois da última alteração antes de enviar (04-fluxos §2). */
export const DEBOUNCE_AUTOSAVE_MS = 800;

const MENSAGEM_OFFLINE =
  'Sem conexão. O registro fica guardado aqui e é enviado quando a internet voltar.';

/**
 * Treino do dia: prescrição + registro do aluno com autosave e fila de reenvio.
 * Atualização otimista: a tela muda na hora; o envio acontece com debounce por série.
 * Se falhar, a operação continua na fila (memória + localStorage) e é reenviada
 * quando a conexão volta (evento `online`) ou no botão "Tentar de novo".
 */
@Injectable({ providedIn: 'root' })
export class TreinoDoDiaState {
  private readonly treino = inject(TreinoRepository);
  private readonly registro = inject(RegistroRepository);
  private readonly fila = inject(FilaReenvio);
  private readonly toast = inject(ToastService);
  private readonly semana = inject(SemanaState);

  private readonly estado = new StateBase<DiaDeTreino>();
  private readonly _sync = signal<Readonly<Record<string, StatusSync>>>({});
  private readonly _enviandoFeedback = signal(false);
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();
  private reenviando = false;
  private avisouOffline = false;

  readonly dia = this.estado.data;
  readonly isLoading = this.estado.isLoading;
  readonly error = this.estado.error;
  readonly sync = this._sync.asReadonly();
  readonly enviandoFeedback = this._enviandoFeedback.asReadonly();

  /** Alterações do dia aberto que ainda não chegaram ao servidor por falha. */
  readonly naoEnviados = computed(() => {
    const dia = this.dia();
    if (!dia) return 0;
    const sync = this._sync();
    return this.fila.doDia(dia.id).filter((op) => sync[op.chave] === 'pendente').length;
  });

  readonly salvando = computed(() => Object.values(this._sync()).includes('salvando'));

  constructor() {
    const aoVoltarConexao = () => void this.reenviar();
    globalThis.addEventListener?.('online', aoVoltarConexao);
    inject(DestroyRef).onDestroy(() => {
      globalThis.removeEventListener?.('online', aoVoltarConexao);
      this.timers.forEach((t) => clearTimeout(t));
      this.timers.clear();
    });
  }

  async carregar(diaId: string): Promise<void> {
    this._sync.set({});
    await this.estado.run(async () =>
      this.fila.aplicarPendentes(await this.treino.buscarDia(diaId)),
    );
    const pendentes = this.fila.doDia(diaId);
    if (pendentes.length > 0) {
      this._sync.set(Object.fromEntries(pendentes.map((op) => [op.chave, 'pendente' as const])));
      void this.reenviar();
    }
  }

  alterarSerie(exercicioId: string, numero: number, alteracao: AlteracaoSerie): void {
    const dia = this.alterarDia((d) => aplicarSerie(d, exercicioId, numero, alteracao));
    const serie = dia && encontrarSerie(dia, exercicioId, numero);
    if (dia && serie) this.agendar({ tipo: 'serie', diaId: dia.id, exercicioId, serie });
  }

  /** Série extra (6ª, 7ª…): só aparece na tela; vai para o servidor quando for preenchida. */
  adicionarSerie(exercicioId: string): void {
    this.alterarDia((d) => {
      const ex = d.exercicios.find((e) => e.prescricao.id === exercicioId);
      if (!ex) return d;
      return aplicarSerie(d, exercicioId, seriesParaExibir(ex).length + 1, {});
    });
  }

  removerSerie(exercicioId: string, numero: number): void {
    const dia = this.alterarDia((d) => removerSerie(d, exercicioId, numero));
    if (dia) this.agendar({ tipo: 'remover-serie', diaId: dia.id, exercicioId, numero });
  }

  alterarExercicio(exercicioId: string, alteracao: AlteracaoExercicio): void {
    const dia = this.alterarDia((d) => aplicarExercicio(d, exercicioId, alteracao));
    const ex = dia?.exercicios.find((e) => e.prescricao.id === exercicioId);
    if (!dia || !ex) return;
    this.agendar({
      tipo: 'exercicio',
      diaId: dia.id,
      exercicioId,
      alteracao: { naoFeito: ex.naoFeito, intervaloTexto: ex.prescricao.intervaloTexto },
    });
  }

  async enviarFeedback(feedback: FeedbackParaEnviar): Promise<boolean> {
    const dia = this.dia();
    if (!dia || this._enviandoFeedback()) return false;
    this._enviandoFeedback.set(true);
    try {
      const salvo = await this.registro.enviarFeedback(dia.id, feedback);
      this.alterarDia((d) => (d.id === dia.id ? { ...d, feedback: salvo } : d));
      this.toast.sucesso('Feedback enviado');
      return true;
    } catch (erro) {
      const e = ErrorAdapter.adapt(erro);
      this.toast.erro(
        e.code === 'SEM_CONEXAO'
          ? 'Sem conexão. Seu feedback não foi enviado; tente de novo quando a internet voltar.'
          : e.userMessage,
      );
      return false;
    } finally {
      this._enviandoFeedback.set(false);
    }
  }

  /** Reenvia tudo o que está na fila (todos os dias), em ordem. Para na primeira falha. */
  async reenviar(): Promise<void> {
    if (this.reenviando) return;
    this.reenviando = true;
    try {
      for (const op of this.fila.operacoes()) {
        if (this.timers.has(op.chave)) continue;
        if (!(await this.enviar(op.chave))) break;
      }
    } finally {
      this.reenviando = false;
    }
  }

  private alterarDia(fn: (dia: DiaDeTreino) => DiaDeTreino): DiaDeTreino | null {
    this.estado.patch(fn);
    const dia = this.dia();
    if (dia) this.semana.atualizarDia(resumoDoDia(dia));
    return dia;
  }

  private agendar(nova: NovaOperacao): void {
    const op = this.fila.colocar(nova);
    this.marcar(op.chave, 'salvando');
    clearTimeout(this.timers.get(op.chave));
    this.timers.set(
      op.chave,
      setTimeout(() => {
        this.timers.delete(op.chave);
        void this.enviar(op.chave);
      }, DEBOUNCE_AUTOSAVE_MS),
    );
  }

  private async enviar(chave: string): Promise<boolean> {
    const op = this.fila.obter(chave);
    if (!op) return true;
    this.marcar(chave, 'salvando');
    try {
      await this.executar(op);
      this.fila.retirar(op);
      this.avisouOffline = false;
      if (!this.fila.obter(chave)) this.marcar(chave, 'salvo');
      return true;
    } catch (erro) {
      if (!this.timers.has(chave)) this.marcar(chave, 'pendente');
      const e = ErrorAdapter.adapt(erro);
      if (e.code !== 'SEM_CONEXAO') this.toast.erro(e.userMessage);
      else if (!this.avisouOffline) {
        this.avisouOffline = true;
        this.toast.info(MENSAGEM_OFFLINE);
      }
      return false;
    }
  }

  private executar(op: OperacaoPendente): Promise<void> {
    switch (op.tipo) {
      case 'serie':
        return this.registro.salvarSerie(op.diaId, op.exercicioId, op.serie);
      case 'remover-serie':
        return this.registro.removerSerie(op.diaId, op.exercicioId, op.numero);
      case 'exercicio':
        return this.registro.salvarExercicio(op.diaId, op.exercicioId, op.alteracao);
    }
  }

  private marcar(chave: string, status: StatusSync): void {
    this._sync.update((s) => ({ ...s, [chave]: status }));
  }
}
