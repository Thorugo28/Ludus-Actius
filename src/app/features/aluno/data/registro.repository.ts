import { Injectable, inject } from '@angular/core';
import { ErrorAdapter } from '@core/errors/error-adapter';
import {
  AlteracaoExercicio,
  DiaDeTreino,
  FeedbackSessao,
  SerieRealizada,
} from '@shared/types/treino';
import { AlunoMockDb } from './mock/aluno-mock.db';
import { aplicarExercicio, aplicarSerie, removerSerie } from './treino.utils';

export type FeedbackParaEnviar = Omit<FeedbackSessao, 'enviadoEm'>;

/**
 * Escritas do aluno: séries, marcações do exercício e feedback da sessão.
 * ETAPA 2: grava no mock. Na etapa 3: upsert em `series_realizadas`
 * (exercicio_prescrito_id + numero_serie), `exercicios_prescritos.intervalo_texto`
 * e `feedback_sessao` (dia_id único), sempre sob RLS.
 */
@Injectable({ providedIn: 'root' })
export class RegistroRepository {
  private readonly db = inject(AlunoMockDb);

  async salvarSerie(diaId: string, exercicioId: string, serie: SerieRealizada): Promise<void> {
    await this.db.escrever((banco) =>
      this.alterarDia(banco.dias, diaId, (d) => aplicarSerie(d, exercicioId, serie.numero, serie)),
    );
  }

  async removerSerie(diaId: string, exercicioId: string, numero: number): Promise<void> {
    await this.db.escrever((banco) =>
      this.alterarDia(banco.dias, diaId, (d) => removerSerie(d, exercicioId, numero)),
    );
  }

  async salvarExercicio(
    diaId: string,
    exercicioId: string,
    alteracao: AlteracaoExercicio,
  ): Promise<void> {
    await this.db.escrever((banco) =>
      this.alterarDia(banco.dias, diaId, (d) => aplicarExercicio(d, exercicioId, alteracao)),
    );
  }

  async enviarFeedback(diaId: string, feedback: FeedbackParaEnviar): Promise<FeedbackSessao> {
    const salvo: FeedbackSessao = { ...feedback, enviadoEm: new Date().toISOString() };
    await this.db.escrever((banco) =>
      this.alterarDia(banco.dias, diaId, (d) => ({ ...d, feedback: salvo })),
    );
    return salvo;
  }

  private alterarDia(
    dias: DiaDeTreino[],
    diaId: string,
    fn: (dia: DiaDeTreino) => DiaDeTreino,
  ): void {
    const i = dias.findIndex((d) => d.id === diaId);
    if (i < 0) throw ErrorAdapter.deCodigo('NAO_ENCONTRADO');
    dias[i] = fn(dias[i]);
  }
}
