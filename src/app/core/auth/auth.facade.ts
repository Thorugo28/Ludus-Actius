import { Injectable, computed, signal } from '@angular/core';
import { Papel, Perfil, Sessao } from './auth.types';

/** Chave do localStorage da sessão falsa (só etapas 1 e 2). */
export const CHAVE_SESSAO_MOCK = 'la.auth.mock';

/** Perfis de demonstração. Nenhum dado real (CLAUDE.md, checklist de PR item 8). */
export const PERFIS_MOCK: Readonly<Record<Papel, Perfil>> = {
  treinador: {
    id: 'mock-treinador',
    nome: 'Treinador Demo',
    email: 'treinador@exemplo.test',
    papel: 'treinador',
  },
  aluno: { id: 'mock-aluno', nome: 'Aluno Demo', email: 'aluno@exemplo.test', papel: 'aluno' },
};

/**
 * Fachada de autenticação. NESTA ETAPA É FALSA: o papel é escolhido na tela de login
 * e guardado no navegador. Na etapa 3 a implementação passa a usar o Supabase Auth
 * (Google, PKCE) mantendo o mesmo contrato público de signals.
 */
@Injectable({ providedIn: 'root' })
export class AuthFacade {
  private readonly _perfil = signal<Perfil | null>(null);
  private readonly _carregando = signal(true);

  readonly perfil = this._perfil.asReadonly();
  readonly carregando = this._carregando.asReadonly();
  readonly sessao = computed<Sessao | null>(() => {
    const perfil = this._perfil();
    return perfil ? { usuarioId: perfil.id, email: perfil.email } : null;
  });
  readonly papel = computed<Papel | null>(() => this._perfil()?.papel ?? null);
  readonly autenticado = computed(() => this._perfil() !== null);
  readonly iniciais = computed(() => iniciais(this._perfil()?.nome ?? ''));

  /** Lê a sessão persistida antes da primeira rota (provideAppInitializer). */
  async init(): Promise<void> {
    const papel = lerPapelSalvo();
    this._perfil.set(papel ? PERFIS_MOCK[papel] : null);
    this._carregando.set(false);
  }

  /** Só no mock: entra com o papel escolhido. */
  async entrarComoMock(papel: Papel): Promise<void> {
    salvarPapel(papel);
    this._perfil.set(PERFIS_MOCK[papel]);
  }

  async sair(): Promise<void> {
    salvarPapel(null);
    this._perfil.set(null);
  }
}

function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '';
  const primeira = partes[0][0];
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
  return (primeira + ultima).toUpperCase();
}

function lerPapelSalvo(): Papel | null {
  try {
    const valor = globalThis.localStorage?.getItem(CHAVE_SESSAO_MOCK);
    return valor === 'treinador' || valor === 'aluno' ? valor : null;
  } catch {
    return null;
  }
}

function salvarPapel(papel: Papel | null): void {
  try {
    if (papel) globalThis.localStorage?.setItem(CHAVE_SESSAO_MOCK, papel);
    else globalThis.localStorage?.removeItem(CHAVE_SESSAO_MOCK);
  } catch {
    // navegação privada sem storage: segue só em memória
  }
}
