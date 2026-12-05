import { Injectable, Injector, inject } from '@angular/core';
import { SUPABASE_CLIENT } from '@core/supabase/supabase.client';
import { Papel, Perfil, Sessao } from './auth.types';

export type EventoSessao = 'entrou' | 'saiu' | 'outro';

/**
 * Única peça do login que fala com o Supabase (Auth + RPC `meu_acesso`).
 * A AuthFacade orquestra; este repositório só traduz chamadas e formatos.
 */
@Injectable({ providedIn: 'root' })
export class AuthRepository {
  private readonly injector = inject(Injector);

  /**
   * Cliente pego só no 1º uso: sem Supabase configurado (produção antes do projeto do
   * Miguel existir) o erro sai em `sessaoAtual()`, que a AuthFacade trata, e o site
   * público abre como visitante em vez de quebrar no bootstrap.
   */
  private get client() {
    return this.injector.get(SUPABASE_CLIENT);
  }

  /** Sessão persistida. No retorno do Google, espera a troca do `?code=` pela sessão. */
  async sessaoAtual(): Promise<Sessao | null> {
    const { data, error } = await this.client.auth.getSession();
    if (error) throw error;
    const usuario = data.session?.user;
    return usuario ? { usuarioId: usuario.id, email: usuario.email ?? '' } : null;
  }

  /**
   * Papel e situação de quem entrou. Nulo quando o e-mail não tem convite
   * (ou o convite do aluno foi desfeito).
   */
  async meuAcesso(): Promise<Perfil | null> {
    const { data, error } = await this.client.rpc('meu_acesso');
    if (error) throw error;
    const linha = data?.[0];
    const papel = linha?.papel as Papel | null | undefined;
    if (!linha || !papel) return null;
    if (papel === 'aluno' && !linha.aluno_id) return null;
    return {
      id: linha.perfil_id,
      nome: linha.nome ?? '',
      email: linha.email ?? '',
      papel,
      alunoId: linha.aluno_id,
      ativo: linha.ativo ?? true,
      admin: papel === 'treinador' && linha.admin === true,
    };
  }

  /** Redireciona para o Google. Volta em `redirectTo` com `?code=` (PKCE). */
  async entrarComGoogle(redirectTo: string): Promise<void> {
    const { error } = await this.client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, queryParams: { prompt: 'select_account' } },
    });
    if (error) throw error;
  }

  async sair(): Promise<void> {
    const { error } = await this.client.auth.signOut();
    if (error) throw error;
  }

  /** Avisa quando a sessão muda (login em outra aba, logout, sessão expirada). */
  aoMudarSessao(fn: (evento: EventoSessao) => void): () => void {
    const { data } = this.client.auth.onAuthStateChange((evento) => {
      fn(evento === 'SIGNED_IN' ? 'entrou' : evento === 'SIGNED_OUT' ? 'saiu' : 'outro');
    });
    return () => data.subscription.unsubscribe();
  }
}
