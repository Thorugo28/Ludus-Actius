import { Injectable, inject } from '@angular/core';
import { InformacoesAluno } from '@shared/types/treino';
import { AlunoMockDb } from './mock/aluno-mock.db';

/**
 * Conteúdo de referência do aluno (recomendações) e marcas de E1RM.
 * ETAPA 2: mock. Na etapa 3: `conteudo_referencia` + `marcas_1rm`.
 */
@Injectable({ providedIn: 'root' })
export class InformacoesRepository {
  private readonly db = inject(AlunoMockDb);

  async buscar(): Promise<InformacoesAluno> {
    return this.db.ler(({ informacoes }) => informacoes);
  }
}
