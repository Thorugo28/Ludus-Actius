import { Injectable, inject } from '@angular/core';
import { ErrorAdapter } from '@core/errors/error-adapter';
import { SUPABASE_CLIENT } from '@core/supabase/supabase.client';
import { Levantamento } from '@shared/types/treino';
import { normalizarNomeExercicio } from '@shared/utils/nome-exercicio';
import {
  ItemCatalogo,
  LinhaExercicioCatalogo,
  LinhaNomeUsado,
  montarCatalogo,
} from './catalogo.types';

export const NOME_EM_OUTRO_EXERCICIO = {
  title: 'Nome já usado',
  userMessage: 'Um desses nomes já está em outro exercício do catálogo.',
};

/**
 * Catálogo de exercícios do painel (etapa 6). O banco religa as prescrições
 * sozinho quando o catálogo muda (trigger), então o histórico já sai agrupado.
 * No modo demonstração, `provideDadosTreinadorDemo()`.
 */
@Injectable({ providedIn: 'root', useFactory: () => new CatalogoSupabaseRepository() })
export abstract class CatalogoRepository {
  abstract listar(): Promise<ItemCatalogo[]>;
  /** Junta os nomes num exercício só, com `nomePrincipal` como nome no histórico. */
  abstract juntar(nomes: readonly string[], nomePrincipal: string): Promise<void>;
  /** Tira um nome (que não seja o principal) do item: ele volta a contar sozinho. */
  abstract separar(itemId: string, nomeNormalizado: string): Promise<void>;
  /** Marca o item como o levantamento base (tira de outro, se houver) ou desmarca. */
  abstract definirLevantamentoBase(item: ItemCatalogo, base: Levantamento | null): Promise<void>;
}

@Injectable()
export class CatalogoSupabaseRepository extends CatalogoRepository {
  private readonly client = inject(SUPABASE_CLIENT);

  async listar(): Promise<ItemCatalogo[]> {
    const [ex, usados] = await Promise.all([
      this.client
        .from('exercicios')
        .select('id, nome, nome_normalizado, apelidos, levantamento_base'),
      this.client.from('exercicios_usados').select('*'),
    ]);
    if (ex.error) throw ex.error;
    if (usados.error) throw usados.error;
    return montarCatalogo(
      (ex.data ?? []) as LinhaExercicioCatalogo[],
      (usados.data ?? []) as LinhaNomeUsado[],
    );
  }

  async juntar(nomes: readonly string[], nomePrincipal: string): Promise<void> {
    await this.rpcJuntar(nomes, nomePrincipal, null);
  }

  async separar(itemId: string, nomeNormalizado: string): Promise<void> {
    const { data, error } = await this.client
      .from('exercicios')
      .select('apelidos')
      .eq('id', itemId)
      .single();
    if (error) throw error;
    const alvo = normalizarNomeExercicio(nomeNormalizado);
    const { error: e2 } = await this.client
      .from('exercicios')
      .update({ apelidos: data.apelidos.filter((a) => a !== alvo) })
      .eq('id', itemId);
    if (e2) throw e2;
  }

  async definirLevantamentoBase(item: ItemCatalogo, base: Levantamento | null): Promise<void> {
    if (base === null) {
      if (!item.id) return;
      const { error } = await this.client
        .from('exercicios')
        .update({ levantamento_base: null })
        .eq('id', item.id);
      if (error) throw error;
      return;
    }
    await this.rpcJuntar(
      item.nomes.map((n) => n.nomeNormalizado),
      item.nome,
      base,
    );
  }

  private async rpcJuntar(
    nomes: readonly string[],
    principal: string,
    base: Levantamento | null,
  ): Promise<void> {
    const { error } = await this.client.rpc('juntar_exercicios', {
      p_nomes: [...nomes],
      p_nome_principal: principal,
      ...(base ? { p_levantamento_base: base } : {}),
    });
    if (error?.message === 'NOME_EM_OUTRO_EXERCICIO') {
      throw ErrorAdapter.deCodigo('CONFLITO', NOME_EM_OUTRO_EXERCICIO);
    }
    if (error) throw error;
  }
}
