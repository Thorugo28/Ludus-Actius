import { Injectable, computed, inject, signal } from '@angular/core';
import { ErrorAdapter } from '@core/errors/error-adapter';
import { StateBase } from '@core/state/state-base';
import { DiaDeTreino, ExercicioDoDia } from '@shared/types/treino';
import { AcompanhamentoRepository } from '../data/acompanhamento.repository';
import { AlunosRepository } from '../data/alunos.repository';
import { AjustePrescricao, SemanaDetalhe } from '../data/painel.types';

/** Semana do aluno no painel: prescrição + registro, comentário do dia, ajustes e publicação. */
@Injectable()
export class SemanaState {
  private readonly repo = inject(AcompanhamentoRepository);
  private readonly alunos = inject(AlunosRepository);
  private readonly estado = new StateBase<SemanaDetalhe>();
  private readonly _podeAlterar = signal(true);

  readonly semana = this.estado.data;
  readonly erro = this.estado.error;
  /** Falso = aluno de outro treinador: a tela vira só leitura (o banco recusa de todo jeito). */
  readonly podeAlterar = this._podeAlterar.asReadonly();
  /** Ids dos dias com comentário sendo salvo. */
  readonly salvandoComentario = signal<ReadonlySet<string>>(new Set());
  readonly publicando = signal(false);

  readonly totais = computed(() => {
    const dias = this.semana()?.dias.filter((d) => !d.descanso) ?? [];
    return {
      dias: dias.length,
      comRegistro: dias.filter((d) => d.feedback || d.exercicios.some((e) => e.series.length))
        .length,
      feedbacks: dias.filter((d) => d.feedback).length,
    };
  });

  carregar(semanaId: string, alunoId?: string): Promise<void> {
    return this.estado.run(async () => {
      const [semana, aluno] = await Promise.all([
        this.repo.buscarSemana(semanaId),
        alunoId ? this.alunos.buscar(alunoId) : null,
      ]);
      this._podeAlterar.set(aluno?.podeAlterar ?? true);
      return semana;
    });
  }

  /** Salva o comentário do dia. Lança AppError em caso de falha. */
  async salvarComentario(diaId: string, texto: string): Promise<void> {
    const comentario = texto.trim() || null;
    this.salvandoComentario.update((s) => new Set(s).add(diaId));
    try {
      await this.repo.salvarComentario(diaId, comentario);
      this.alterarDia(diaId, (d) => ({ ...d, comentarioTreinador: comentario }));
    } catch (e) {
      throw ErrorAdapter.adapt(e);
    } finally {
      this.salvandoComentario.update((s) => {
        const n = new Set(s);
        n.delete(diaId);
        return n;
      });
    }
  }

  /** Ajuste pequeno na prescrição de um exercício. Lança AppError em caso de falha. */
  async ajustar(exercicioId: string, ajuste: AjustePrescricao): Promise<void> {
    try {
      await this.repo.ajustarExercicio(exercicioId, ajuste);
    } catch (e) {
      throw ErrorAdapter.adapt(e);
    }
    this.estado.patch((s) => ({
      ...s,
      dias: s.dias.map((d) => ({
        ...d,
        exercicios: d.exercicios.map((e) =>
          e.prescricao.id === exercicioId
            ? { ...e, prescricao: { ...e.prescricao, ...ajuste } }
            : e,
        ),
      })),
    }));
  }

  /** Novo exercício no fim do dia. Lança AppError em caso de falha. */
  async adicionarExercicio(diaId: string, dados: AjustePrescricao): Promise<void> {
    let novo: ExercicioDoDia;
    try {
      novo = await this.repo.adicionarExercicio(diaId, dados);
    } catch (e) {
      throw ErrorAdapter.adapt(e);
    }
    this.alterarDia(diaId, (d) => ({ ...d, exercicios: [...d.exercicios, novo] }));
  }

  /** Remove um exercício sem registro do aluno. Lança AppError em caso de falha. */
  async removerExercicio(diaId: string, exercicioId: string): Promise<void> {
    try {
      await this.repo.removerExercicio(exercicioId);
    } catch (e) {
      throw ErrorAdapter.adapt(e);
    }
    this.alterarDia(diaId, (d) => ({
      ...d,
      exercicios: d.exercicios.filter((e) => e.prescricao.id !== exercicioId),
    }));
  }

  /** Publica ou volta para rascunho. Lança AppError em caso de falha. */
  async definirPublicacao(publicar: boolean): Promise<void> {
    const semana = this.semana();
    if (!semana) return;
    this.publicando.set(true);
    try {
      const publicadaEm = await this.repo.definirPublicacao(semana.id, publicar);
      this.estado.patch((s) => ({ ...s, publicadaEm }));
    } catch (e) {
      throw ErrorAdapter.adapt(e);
    } finally {
      this.publicando.set(false);
    }
  }

  private alterarDia(diaId: string, fn: (d: DiaDeTreino) => DiaDeTreino): void {
    this.estado.patch((s) => ({ ...s, dias: s.dias.map((d) => (d.id === diaId ? fn(d) : d)) }));
  }
}
