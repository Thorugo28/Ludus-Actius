import { Injectable, inject } from '@angular/core';
import { AuthFacade } from '@core/auth/auth.facade';
import { ErrorAdapter } from '@core/errors/error-adapter';
import { SUPABASE_CLIENT } from '@core/supabase/supabase.client';
import { DiaDeTreino, SemanaAtual } from '@shared/types/treino';
import { LinhaDia, paraDia } from '@shared/types/treino.mapper';
import { resumoDoDia } from './treino.utils';

/** Colunas de um dia completo (prescrição + registro + feedback). */
export const SELECT_DIA = `id, semana_id, numero, descanso, comentario_treinador,
  exercicios_prescritos ( id, posicao, nome_original, series_qtd, series_texto, reps_min, reps_max,
    reps_texto, carga_kg, carga_texto, rpe_min, rpe_max, equipamento, intervalo_texto, nao_feito,
    series_realizadas ( numero_serie, carga_kg, carga_texto, reps, feita ) ),
  feedback_sessao ( satisfacao, dificuldade, incomodo, ritmo_ok, texto, enviado_em )`;

export const NAO_ENCONTRADO_DIA = {
  title: 'Dia não encontrado',
  userMessage: 'Este dia de treino não existe ou não está mais disponível.',
};

/**
 * Leitura da prescrição (semana atual e treino do dia) do aluno logado.
 * Padrão: Supabase (o RLS só devolve semanas publicadas do próprio aluno).
 * No modo demonstração, `provideDadosDemo()` troca por TreinoMockRepository.
 */
@Injectable({ providedIn: 'root', useFactory: () => new TreinoSupabaseRepository() })
export abstract class TreinoRepository {
  /** Semana publicada mais recente do aluno logado, ou nulo se ainda não há nenhuma. */
  abstract buscarSemanaAtual(): Promise<SemanaAtual | null>;
  abstract buscarDia(diaId: string): Promise<DiaDeTreino>;
}

interface LinhaSemana {
  id: string;
  numero: number;
  periodo: string | null;
  ciclos: { nome: string | null; objetivos: string | null; total_semanas: number | null } | null;
  dias: LinhaDia[];
}

@Injectable()
export class TreinoSupabaseRepository extends TreinoRepository {
  private readonly client = inject(SUPABASE_CLIENT);
  private readonly auth = inject(AuthFacade);

  async buscarSemanaAtual(): Promise<SemanaAtual | null> {
    let consulta = this.client
      .from('semanas')
      .select(
        `id, numero, periodo, ciclos ( nome, objetivos, total_semanas ), dias ( ${SELECT_DIA} )`,
      );
    // Treinador que também é aluno lê pelo RLS as semanas de outros alunos: filtra as dele.
    const alunoId = this.auth.perfil()?.alunoId;
    if (alunoId) consulta = consulta.eq('aluno_id', alunoId);
    const { data, error } = await consulta
      .not('publicada_em', 'is', null)
      .order('publicada_em', { ascending: false })
      .order('numero', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const semana = data as unknown as LinhaSemana;
    return {
      id: semana.id,
      numero: semana.numero,
      totalSemanas: semana.ciclos?.total_semanas ?? null,
      periodo: semana.periodo,
      cicloNome: semana.ciclos?.nome ?? null,
      objetivosCiclo: semana.ciclos?.objetivos ?? null,
      dias: semana.dias
        .map(paraDia)
        .sort((a, b) => a.numero - b.numero)
        .map(resumoDoDia),
    };
  }

  async buscarDia(diaId: string): Promise<DiaDeTreino> {
    const { data, error } = await this.client
      .from('dias')
      .select(SELECT_DIA)
      .eq('id', diaId)
      .maybeSingle();
    // id que não é uuid (link antigo, digitado errado) vira "não encontrado".
    if (error && error.code !== '22P02') throw error;
    if (!data) throw ErrorAdapter.deCodigo('NAO_ENCONTRADO', NAO_ENCONTRADO_DIA);
    return paraDia(data as unknown as LinhaDia);
  }
}
