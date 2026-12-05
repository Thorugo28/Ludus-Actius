import { Injectable, inject } from '@angular/core';
import { ErrorAdapter } from '@core/errors/error-adapter';
import { SUPABASE_CLIENT } from '@core/supabase/supabase.client';
import { DadosTreinador, Treinador } from './painel.types';

export const TREINADOR_COM_ALUNOS = {
  title: 'Treinador com alunos',
  userMessage: 'Este treinador ainda é responsável por alunos. Passe os alunos para outro antes.',
};

export const PROPRIO_ACESSO = {
  title: 'Não dá para fazer isso',
  userMessage: 'Você não pode remover a si mesmo nem tirar o seu próprio acesso de mestre.',
};

/**
 * Lista de treinadores (`treinadores_autorizados`), só para o treinador mestre.
 * A tabela não abre para a API: tudo passa pelas funções `listar/salvar/remover_treinador`,
 * que conferem no banco se quem chama é mestre. Mock em `provideDadosTreinadorDemo()`.
 */
@Injectable({ providedIn: 'root', useFactory: () => new TreinadoresSupabaseRepository() })
export abstract class TreinadoresRepository {
  abstract listar(): Promise<Treinador[]>;
  /** Adiciona ou altera (nome, mestre). O e-mail Google passa a entrar como treinador. */
  abstract salvar(dados: DadosTreinador): Promise<void>;
  /** Recusa se ainda for responsável por alunos. */
  abstract remover(email: string): Promise<void>;
}

/** Erros com dica (hint) das funções do banco → mensagem em português. */
export function erroDeTreinador(error: { hint?: string }): unknown {
  if (error.hint === 'TREINADOR_COM_ALUNOS') {
    return ErrorAdapter.deCodigo('CONFLITO', TREINADOR_COM_ALUNOS);
  }
  if (error.hint === 'ULTIMO_ADMIN') return ErrorAdapter.deCodigo('CONFLITO', PROPRIO_ACESSO);
  return error;
}

@Injectable()
export class TreinadoresSupabaseRepository extends TreinadoresRepository {
  private readonly client = inject(SUPABASE_CLIENT);

  async listar(): Promise<Treinador[]> {
    const { data, error } = await this.client.rpc('listar_treinadores');
    if (error) throw error;
    return (data ?? []).map((l) => ({
      email: l.email,
      nome: l.nome,
      admin: l.admin,
      perfilId: l.perfil_id ?? null,
      alunos: l.alunos ?? 0,
    }));
  }

  async salvar(dados: DadosTreinador): Promise<void> {
    const { error } = await this.client.rpc('salvar_treinador', {
      p_email: dados.email.trim().toLowerCase(),
      p_nome: dados.nome?.trim() || undefined,
      p_admin: dados.admin,
    });
    if (error) throw erroDeTreinador(error);
  }

  async remover(email: string): Promise<void> {
    const { error } = await this.client.rpc('remover_treinador', { p_email: email });
    if (error) throw erroDeTreinador(error);
  }
}
