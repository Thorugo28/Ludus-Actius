import { Injectable, inject } from '@angular/core';
import { SUPABASE_CLIENT } from '@core/supabase/supabase.client';
import { InformacoesAluno, Levantamento, Marca1rm } from '@shared/types/treino';
import { e1rmDeMarca } from '@shared/utils/e1rm';

/**
 * Conteúdo de referência do aluno (recomendações) e marcas de E1RM.
 * Padrão: Supabase (`conteudo_referencia` + `marcas_1rm`).
 * No modo demonstração, `provideDadosDemo()` troca por InformacoesMockRepository.
 */
@Injectable({ providedIn: 'root', useFactory: () => new InformacoesSupabaseRepository() })
export abstract class InformacoesRepository {
  abstract buscar(): Promise<InformacoesAluno>;
}

const LEVANTAMENTOS: readonly Levantamento[] = ['agachamento', 'supino', 'terra'];

interface LinhaRecomendacao {
  aluno_id: string | null;
  conteudo: string;
}

interface LinhaMarca {
  levantamento: string;
  carga_kg: number;
  reps: number;
  e1rm_kg: number | null;
}

/** Uma recomendação por linha; tira a numeração da planilha ("1- ", "2) "). */
export function separarRecomendacoes(conteudo: string): string[] {
  return conteudo
    .split(/\r?\n/)
    .map((linha) => linha.replace(/^\s*\d+\s*[-.)–]\s*/, '').trim())
    .filter(Boolean);
}

/** A marca mais recente de cada levantamento (linhas já vêm da mais nova para a mais antiga). */
export function marcasAtuais(linhas: readonly LinhaMarca[]): Marca1rm[] {
  return LEVANTAMENTOS.flatMap((levantamento) => {
    const l = linhas.find((m) => m.levantamento === levantamento);
    return l
      ? [
          {
            levantamento,
            cargaKg: l.carga_kg,
            reps: l.reps,
            e1rmKg: e1rmDeMarca(l.carga_kg, l.reps, l.e1rm_kg),
          },
        ]
      : [];
  });
}

@Injectable()
export class InformacoesSupabaseRepository extends InformacoesRepository {
  private readonly client = inject(SUPABASE_CLIENT);

  async buscar(): Promise<InformacoesAluno> {
    const [recomendacoes, marcas] = await Promise.all([
      this.client
        .from('conteudo_referencia')
        .select('aluno_id, conteudo')
        .eq('tipo', 'recomendacoes')
        .order('atualizado_em', { ascending: false }),
      this.client
        .from('marcas_1rm')
        .select('levantamento, carga_kg, reps, e1rm_kg')
        .order('data', { ascending: false })
        .order('criado_em', { ascending: false }),
    ]);
    if (recomendacoes.error) throw recomendacoes.error;
    if (marcas.error) throw marcas.error;

    // A recomendação específica do aluno vence a geral do treinador.
    const linhas = (recomendacoes.data ?? []) as LinhaRecomendacao[];
    const escolhida = linhas.find((l) => l.aluno_id !== null) ?? linhas[0];
    return {
      recomendacoes: escolhida ? separarRecomendacoes(escolhida.conteudo) : [],
      marcas: marcasAtuais((marcas.data ?? []) as LinhaMarca[]),
    };
  }
}
