import { Injectable, inject } from '@angular/core';
import { SUPABASE_CLIENT } from '@core/supabase/supabase.client';
import { AlteracaoExercicio, FeedbackSessao, SerieRealizada } from '@shared/types/treino';
import { LinhaFeedback, paraFeedback } from '@shared/types/treino.mapper';

export type FeedbackParaEnviar = Omit<FeedbackSessao, 'enviadoEm'>;

/**
 * Escritas do aluno: séries, marcações do exercício e feedback da sessão.
 * Padrão: Supabase, sempre sob RLS (aluno desativado só lê).
 * No modo demonstração, `provideDadosDemo()` troca por RegistroMockRepository.
 */
@Injectable({ providedIn: 'root', useFactory: () => new RegistroSupabaseRepository() })
export abstract class RegistroRepository {
  abstract salvarSerie(diaId: string, exercicioId: string, serie: SerieRealizada): Promise<void>;
  abstract removerSerie(diaId: string, exercicioId: string, numero: number): Promise<void>;
  abstract salvarExercicio(
    diaId: string,
    exercicioId: string,
    alteracao: AlteracaoExercicio,
  ): Promise<void>;
  abstract enviarFeedback(diaId: string, feedback: FeedbackParaEnviar): Promise<FeedbackSessao>;
}

@Injectable()
export class RegistroSupabaseRepository extends RegistroRepository {
  private readonly client = inject(SUPABASE_CLIENT);

  /** Upsert por (exercício, nº da série): a mesma série pode ser salva várias vezes. */
  async salvarSerie(_diaId: string, exercicioId: string, serie: SerieRealizada): Promise<void> {
    const { error } = await this.client.from('series_realizadas').upsert(
      {
        exercicio_prescrito_id: exercicioId,
        numero_serie: serie.numero,
        carga_kg: serie.cargaKg,
        carga_texto: serie.cargaTexto,
        reps: serie.reps,
        feita: serie.feita,
        origem: 'portal',
        registrado_em: new Date().toISOString(),
      },
      { onConflict: 'exercicio_prescrito_id,numero_serie' },
    );
    if (error) throw error;
  }

  async removerSerie(_diaId: string, exercicioId: string, numero: number): Promise<void> {
    const { error } = await this.client
      .from('series_realizadas')
      .delete()
      .eq('exercicio_prescrito_id', exercicioId)
      .eq('numero_serie', numero);
    if (error) throw error;
  }

  /** "Não fiz" e intervalo: o aluno não pode mexer no resto da prescrição (função no banco). */
  async salvarExercicio(
    _diaId: string,
    exercicioId: string,
    alteracao: AlteracaoExercicio,
  ): Promise<void> {
    const { error } = await this.client.rpc('registrar_exercicio', {
      p_exercicio_prescrito_id: exercicioId,
      p_nao_feito: alteracao.naoFeito,
      p_intervalo_texto: alteracao.intervaloTexto ?? undefined,
      p_alterar_intervalo: alteracao.intervaloTexto !== undefined,
    });
    if (error) throw error;
  }

  /** Um feedback por dia (dia_id único); reenviar substitui. enviado_em vem do servidor. */
  async enviarFeedback(diaId: string, feedback: FeedbackParaEnviar): Promise<FeedbackSessao> {
    const { data, error } = await this.client
      .from('feedback_sessao')
      .upsert(
        {
          dia_id: diaId,
          satisfacao: feedback.satisfacao,
          dificuldade: feedback.dificuldade,
          incomodo: feedback.incomodo,
          ritmo_ok: feedback.ritmoOk,
          texto: feedback.texto,
        },
        { onConflict: 'dia_id' },
      )
      .select('satisfacao, dificuldade, incomodo, ritmo_ok, texto, enviado_em')
      .single();
    if (error) throw error;
    return paraFeedback(data as LinhaFeedback);
  }
}
