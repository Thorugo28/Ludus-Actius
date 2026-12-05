import { Injectable, Provider, inject } from '@angular/core';
import { ErrorAdapter } from '@core/errors/error-adapter';
import {
  AlteracaoExercicio,
  DiaDeTreino,
  FeedbackSessao,
  InformacoesAluno,
  SemanaAtual,
  SerieRealizada,
} from '@shared/types/treino';
import { InformacoesRepository } from '../informacoes.repository';
import { FeedbackParaEnviar, RegistroRepository } from '../registro.repository';
import { NAO_ENCONTRADO_DIA, TreinoRepository } from '../treino.repository';
import { aplicarExercicio, aplicarSerie, removerSerie, resumoDoDia } from '../treino.utils';
import { AlunoMockDb } from './aluno-mock.db';

/**
 * Repositórios do modo demonstração (`npm run start:demo`, E2E e testes de tela):
 * mesmo contrato dos repositórios do Supabase, lendo e gravando no AlunoMockDb.
 */

@Injectable()
export class TreinoMockRepository extends TreinoRepository {
  private readonly db = inject(AlunoMockDb);

  async buscarSemanaAtual(): Promise<SemanaAtual | null> {
    return this.db.ler(({ semana, dias }) => ({
      ...semana,
      dias: [...dias].sort((a, b) => a.numero - b.numero).map(resumoDoDia),
    }));
  }

  async buscarDia(diaId: string): Promise<DiaDeTreino> {
    const dia = await this.db.ler(({ dias }) => dias.find((d) => d.id === diaId) ?? null);
    if (!dia) throw ErrorAdapter.deCodigo('NAO_ENCONTRADO', NAO_ENCONTRADO_DIA);
    return dia;
  }
}

@Injectable()
export class RegistroMockRepository extends RegistroRepository {
  private readonly db = inject(AlunoMockDb);

  async salvarSerie(diaId: string, exercicioId: string, serie: SerieRealizada): Promise<void> {
    await this.db.escrever((banco) =>
      alterarDia(banco.dias, diaId, (d) => aplicarSerie(d, exercicioId, serie.numero, serie)),
    );
  }

  async removerSerie(diaId: string, exercicioId: string, numero: number): Promise<void> {
    await this.db.escrever((banco) =>
      alterarDia(banco.dias, diaId, (d) => removerSerie(d, exercicioId, numero)),
    );
  }

  async salvarExercicio(
    diaId: string,
    exercicioId: string,
    alteracao: AlteracaoExercicio,
  ): Promise<void> {
    await this.db.escrever((banco) =>
      alterarDia(banco.dias, diaId, (d) => aplicarExercicio(d, exercicioId, alteracao)),
    );
  }

  async enviarFeedback(diaId: string, feedback: FeedbackParaEnviar): Promise<FeedbackSessao> {
    const salvo: FeedbackSessao = { ...feedback, enviadoEm: new Date().toISOString() };
    await this.db.escrever((banco) =>
      alterarDia(banco.dias, diaId, (d) => ({ ...d, feedback: salvo })),
    );
    return salvo;
  }
}

@Injectable()
export class InformacoesMockRepository extends InformacoesRepository {
  private readonly db = inject(AlunoMockDb);

  async buscar(): Promise<InformacoesAluno> {
    return this.db.ler(({ informacoes }) => informacoes);
  }
}

function alterarDia(
  dias: DiaDeTreino[],
  diaId: string,
  fn: (dia: DiaDeTreino) => DiaDeTreino,
): void {
  const i = dias.findIndex((d) => d.id === diaId);
  if (i < 0) throw ErrorAdapter.deCodigo('NAO_ENCONTRADO');
  dias[i] = fn(dias[i]);
}

/** Troca os repositórios do aluno pelos do modo demonstração. */
export function provideDadosDemo(): Provider[] {
  return [
    { provide: TreinoRepository, useClass: TreinoMockRepository },
    { provide: RegistroRepository, useClass: RegistroMockRepository },
    { provide: InformacoesRepository, useClass: InformacoesMockRepository },
  ];
}
