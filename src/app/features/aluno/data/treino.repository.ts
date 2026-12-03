import { Injectable, inject } from '@angular/core';
import { ErrorAdapter } from '@core/errors/error-adapter';
import { DiaDeTreino, SemanaAtual } from '@shared/types/treino';
import { AlunoMockDb } from './mock/aluno-mock.db';
import { resumoDoDia } from './treino.utils';

/**
 * Leitura da prescrição (semana atual e treino do dia).
 * ETAPA 2: lê do mock em memória. Na etapa 3 passa a usar o Supabase com o mesmo contrato.
 */
@Injectable({ providedIn: 'root' })
export class TreinoRepository {
  private readonly db = inject(AlunoMockDb);

  /** Semana mais recente publicada para o aluno logado, ou nulo se ainda não há nenhuma. */
  async buscarSemanaAtual(): Promise<SemanaAtual | null> {
    return this.db.ler(({ semana, dias }) => ({
      ...semana,
      dias: [...dias].sort((a, b) => a.numero - b.numero).map(resumoDoDia),
    }));
  }

  async buscarDia(diaId: string): Promise<DiaDeTreino> {
    const dia = await this.db.ler(({ dias }) => dias.find((d) => d.id === diaId) ?? null);
    if (!dia) {
      throw ErrorAdapter.deCodigo('NAO_ENCONTRADO', {
        title: 'Dia não encontrado',
        userMessage: 'Este dia de treino não existe ou não está mais disponível.',
      });
    }
    return dia;
  }
}
