import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { environment } from '@env/environment';
import { AuthRepository } from './auth.repository';
import { Papel, Perfil, Sessao, temPapel } from './auth.types';

/** Chave do localStorage da sessão falsa (modo demonstração). */
export const CHAVE_SESSAO_MOCK = 'la.auth.mock';

/** Onde guardamos a URL pedida antes de ir ao Google (sobrevive ao redirecionamento). */
export const CHAVE_VOLTA = 'la.auth.volta';

/** Perfis do modo demonstração. Nenhum dado real (CLAUDE.md, checklist de PR item 8). */
export const PERFIS_MOCK: Readonly<Record<Papel, Perfil>> = {
  // Treinador mestre que também treina (mostra a troca Painel / Minha área).
  treinador: {
    id: 'mock-treinador',
    nome: 'Treinador Demo',
    email: 'treinador@exemplo.test',
    papel: 'treinador',
    admin: true,
    alunoId: 'mock-aluno',
    ativo: true,
  },
  aluno: {
    id: 'mock-aluno',
    nome: 'Aluno Demo',
    email: 'aluno@exemplo.test',
    papel: 'aluno',
    alunoId: 'mock-aluno',
    ativo: true,
  },
};

/**
 * Fachada de autenticação: contrato de signals usado por guards, layouts e telas.
 * Duas implementações: Supabase (padrão) e demonstração (`environment.demo`).
 */
@Injectable({
  providedIn: 'root',
  useFactory: () => (environment.demo ? new AuthFacadeDemo() : new AuthFacadeSupabase()),
})
export abstract class AuthFacade {
  protected readonly _perfil = signal<Perfil | null>(null);
  protected readonly _carregando = signal(true);
  protected readonly _semAcesso = signal(false);
  protected readonly _sessao = signal<Sessao | null>(null);

  /** true no modo demonstração (login falso com escolha de papel). */
  abstract readonly demo: boolean;

  readonly perfil = this._perfil.asReadonly();
  readonly carregando = this._carregando.asReadonly();
  /** Entrou com o Google, mas o e-mail não tem convite: vai para /acesso-negado. */
  readonly semAcesso = this._semAcesso.asReadonly();
  readonly sessao = this._sessao.asReadonly();
  /** Papel principal (área inicial). Para saber se pode entrar numa área, use `ehTreinador`/`ehAluno`. */
  readonly papel = computed<Papel | null>(() => this._perfil()?.papel ?? null);
  readonly ehTreinador = computed(() => temPapel(this._perfil(), 'treinador'));
  readonly ehAluno = computed(() => temPapel(this._perfil(), 'aluno'));
  /** Treinador mestre: altera todos os alunos e gerencia treinadores. */
  readonly ehAdmin = computed(() => this.ehTreinador() && !!this._perfil()?.admin);
  /** Logado E com papel. */
  readonly autenticado = computed(() => this._perfil() !== null);
  readonly iniciais = computed(() => iniciais(this._perfil()?.nome ?? ''));

  /** Lê a sessão antes da primeira rota (provideAppInitializer). */
  abstract init(): Promise<void>;
  /** Vai para o Google; `volta` é a tela pedida antes do login. */
  abstract entrarComGoogle(volta?: string | null): Promise<void>;
  /** Só no modo demonstração. */
  abstract entrarComoMock(papel: Papel): Promise<void>;
  abstract sair(): Promise<void>;

  /** Lê e apaga a tela pedida antes do login. */
  consumirVolta(): string | null {
    try {
      const volta = globalThis.sessionStorage?.getItem(CHAVE_VOLTA) ?? null;
      globalThis.sessionStorage?.removeItem(CHAVE_VOLTA);
      return volta;
    } catch {
      return null;
    }
  }

  protected guardarVolta(volta: string | null | undefined): void {
    try {
      if (volta) globalThis.sessionStorage?.setItem(CHAVE_VOLTA, volta);
      else globalThis.sessionStorage?.removeItem(CHAVE_VOLTA);
    } catch {
      // sem storage: depois do login cai na área do papel
    }
  }

  protected definirPerfil(perfil: Perfil | null, semAcesso = false): void {
    this._perfil.set(perfil);
    this._semAcesso.set(semAcesso);
  }
}

/** Login real: Google via Supabase Auth (PKCE) + papel vindo de `meu_acesso()`. */
@Injectable()
export class AuthFacadeSupabase extends AuthFacade {
  readonly demo = false;
  private readonly repo = inject(AuthRepository);
  private readonly destroyRef = inject(DestroyRef);

  async init(): Promise<void> {
    try {
      const sessao = await this.repo.sessaoAtual();
      this._sessao.set(sessao);
      if (sessao) await this.carregarAcesso();
      const parar = this.repo.aoMudarSessao((evento) => {
        // Fora do callback do Auth: chamar o banco dentro dele pode travar o supabase-js.
        setTimeout(() => void this.aoMudarSessao(evento));
      });
      this.destroyRef.onDestroy(parar);
    } catch (erro) {
      // Sem Supabase configurado ou fora do ar: segue como visitante (o site público abre).
      console.error('[auth] não foi possível ler a sessão', erro);
      this._sessao.set(null);
      this.definirPerfil(null);
    } finally {
      this._carregando.set(false);
    }
  }

  async entrarComGoogle(volta?: string | null): Promise<void> {
    this.guardarVolta(volta);
    await this.repo.entrarComGoogle(`${globalThis.location.origin}/auth/callback`);
  }

  entrarComoMock(): Promise<void> {
    return Promise.reject(new Error('Login de demonstração desligado (environment.demo = false).'));
  }

  async sair(): Promise<void> {
    try {
      await this.repo.sair();
    } catch (erro) {
      // Sessão já inexistente ou sem rede: o importante é limpar o lado do navegador.
      console.warn('[auth] erro ao sair', erro);
    } finally {
      this._sessao.set(null);
      this.definirPerfil(null);
    }
  }

  private async aoMudarSessao(evento: 'entrou' | 'saiu' | 'outro'): Promise<void> {
    if (evento === 'saiu') {
      this._sessao.set(null);
      this.definirPerfil(null);
    } else if (evento === 'entrou' && !this._perfil()) {
      this._sessao.set(await this.repo.sessaoAtual());
      await this.carregarAcesso();
    }
  }

  private async carregarAcesso(): Promise<void> {
    const perfil = await this.repo.meuAcesso();
    this.definirPerfil(perfil, perfil === null);
  }
}

/** Login falso (modo demonstração e E2E): o papel é escolhido na tela /entrar. */
@Injectable()
export class AuthFacadeDemo extends AuthFacade {
  readonly demo = true;

  async init(): Promise<void> {
    const papel = lerPapelSalvo();
    this.aplicar(papel);
    this._carregando.set(false);
  }

  entrarComGoogle(): Promise<void> {
    return Promise.reject(new Error('No modo demonstração, escolha o perfil na tela de login.'));
  }

  async entrarComoMock(papel: Papel): Promise<void> {
    salvarPapel(papel);
    this.aplicar(papel);
  }

  async sair(): Promise<void> {
    salvarPapel(null);
    this.aplicar(null);
  }

  private aplicar(papel: Papel | null): void {
    const perfil = papel ? PERFIS_MOCK[papel] : null;
    this.definirPerfil(perfil);
    this._sessao.set(perfil ? { usuarioId: perfil.id, email: perfil.email } : null);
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
