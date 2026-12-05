import { Injectable, computed, inject, signal } from '@angular/core';
import { AppError } from '@core/errors/app-error';
import { ErrorAdapter } from '@core/errors/error-adapter';
import { StateBase } from '@core/state/state-base';
import { AcompanhamentoRepository } from '../data/acompanhamento.repository';
import { AlunosRepository } from '../data/alunos.repository';
import { AlunoPainel, CicloComSemanas, FeedbackRecente, MarcaAtual } from '../data/painel.types';

export interface DetalheAluno {
  readonly aluno: AlunoPainel;
  readonly ciclos: readonly CicloComSemanas[];
  readonly marcas: readonly MarcaAtual[];
  readonly feedbacks: readonly FeedbackRecente[];
}

/** Tela Aluno: dados, situação, ciclos/semanas, E1RM e últimos feedbacks. Escopo da página. */
@Injectable()
export class AlunoDetalheState {
  private readonly alunos = inject(AlunosRepository);
  private readonly acompanhamento = inject(AcompanhamentoRepository);
  private readonly estado = new StateBase<DetalheAluno>();

  readonly dados = this.estado.data;
  readonly erro = this.estado.error;
  readonly aluno = computed(() => this.estado.data()?.aluno ?? null);
  readonly alterandoSituacao = signal(false);
  readonly erroSituacao = signal<AppError | null>(null);

  carregar(alunoId: string): Promise<void> {
    return this.estado.run(async () => {
      const [aluno, ciclos, marcas, feedbacks] = await Promise.all([
        this.alunos.buscar(alunoId),
        this.acompanhamento.listarCiclos(alunoId),
        this.acompanhamento.listarMarcas(alunoId),
        this.acompanhamento.listarFeedbacksRecentes(alunoId, 5),
      ]);
      return { aluno, ciclos, marcas, feedbacks };
    });
  }

  /** Depois de editar no diálogo. */
  substituirAluno(aluno: AlunoPainel): void {
    this.estado.patch((d) => ({ ...d, aluno }));
  }

  async definirAtivo(ativo: boolean): Promise<boolean> {
    const aluno = this.aluno();
    if (!aluno) return false;
    this.alterandoSituacao.set(true);
    this.erroSituacao.set(null);
    try {
      this.substituirAluno(await this.alunos.definirAtivo(aluno.id, ativo));
      return true;
    } catch (e) {
      this.erroSituacao.set(ErrorAdapter.adapt(e));
      return false;
    } finally {
      this.alterandoSituacao.set(false);
    }
  }
}
