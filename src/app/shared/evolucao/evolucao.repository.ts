import { Injectable, inject } from '@angular/core';
import { AuthFacade } from '@core/auth/auth.facade';
import { SUPABASE_CLIENT } from '@core/supabase/supabase.client';
import { DadosEvolucao, MarcaE1rm, NovaMarcaManual } from './evolucao.types';
import { LinhaMarcaE1rm, LinhaSemanaHistorico, paraMarca, paraRegistros } from './evolucao.mapper';

export const SELECT_HISTORICO = `id, numero, data_inicio, ciclos ( nome ),
  dias ( numero, exercicios_prescritos ( id, posicao, nome_original, nao_feito, series_qtd,
    series_texto, reps_min, reps_max, reps_texto, carga_kg, carga_texto, rpe_min, rpe_max,
    exercicios ( id, nome, levantamento_base ),
    series_realizadas ( numero_serie, carga_kg, carga_texto, reps, feita, origem, registrado_em ) ) )`;

export const SELECT_MARCA =
  'id, levantamento, carga_kg, reps, e1rm_kg, data, origem, observacao, semanas ( numero )';

/**
 * Histórico e evolução (etapa 6): séries registradas e marcas de E1RM de um aluno.
 * Aluno: `alunoId` nulo (o RLS devolve só o dele, e só semanas publicadas).
 * Treinador: `alunoId` do aluno; também grava o E1RM informado "de cabeça".
 * No modo demonstração, `provideEvolucaoDemo()`.
 */
@Injectable({ providedIn: 'root', useFactory: () => new EvolucaoSupabaseRepository() })
export abstract class EvolucaoRepository {
  abstract buscar(alunoId: string | null): Promise<DadosEvolucao>;
  abstract registrarMarca(alunoId: string, marca: NovaMarcaManual): Promise<MarcaE1rm>;
  abstract removerMarca(marcaId: string): Promise<void>;
}

@Injectable()
export class EvolucaoSupabaseRepository extends EvolucaoRepository {
  private readonly client = inject(SUPABASE_CLIENT);
  private readonly auth = inject(AuthFacade);

  async buscar(alunoId: string | null): Promise<DadosEvolucao> {
    let semanas = this.client.from('semanas').select(SELECT_HISTORICO);
    let marcas = this.client.from('marcas_1rm').select(SELECT_MARCA);
    // Aluno logado: só as publicadas, e só as dele (o treinador que também é aluno
    // enxerga pelo RLS os outros alunos).
    const filtro = alunoId ?? this.auth.perfil()?.alunoId ?? null;
    if (filtro) {
      semanas = semanas.eq('aluno_id', filtro);
      marcas = marcas.eq('aluno_id', filtro);
    }
    if (!alunoId) semanas = semanas.not('publicada_em', 'is', null);
    const [s, m] = await Promise.all([
      semanas.order('numero'),
      marcas.order('data').order('criado_em'),
    ]);
    if (s.error) throw s.error;
    if (m.error) throw m.error;
    return {
      registros: paraRegistros((s.data ?? []) as unknown as LinhaSemanaHistorico[]),
      marcas: ((m.data ?? []) as unknown as LinhaMarcaE1rm[])
        .map(paraMarca)
        .filter((x): x is MarcaE1rm => x !== null),
    };
  }

  async registrarMarca(alunoId: string, marca: NovaMarcaManual): Promise<MarcaE1rm> {
    const { data, error } = await this.client
      .from('marcas_1rm')
      .insert({
        aluno_id: alunoId,
        levantamento: marca.levantamento,
        carga_kg: marca.e1rmKg,
        reps: 1,
        e1rm_kg: marca.e1rmKg,
        data: marca.data,
        origem: 'manual',
        observacao: marca.observacao?.trim() || null,
      })
      .select(SELECT_MARCA)
      .single();
    if (error) throw error;
    const salva = paraMarca(data as unknown as LinhaMarcaE1rm);
    if (!salva) throw new Error('Marca inválida.');
    return salva;
  }

  async removerMarca(marcaId: string): Promise<void> {
    const { error } = await this.client
      .from('marcas_1rm')
      .delete()
      .eq('id', marcaId)
      .eq('origem', 'manual');
    if (error) throw error;
  }
}
