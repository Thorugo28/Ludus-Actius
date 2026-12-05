import { Provider, computed, signal } from '@angular/core';
import { AuthFacade, PERFIS_MOCK } from '@core/auth/auth.facade';
import { Papel, Perfil } from '@core/auth/auth.types';

/** AuthFacade falsa e controlável para testes. */
export class AuthFacadeFake {
  /** Ligue nos testes do modo demonstração. */
  demo = false;
  readonly perfilAtual = signal<Perfil | null>(null);
  readonly semAcessoAtual = signal(false);
  readonly voltaGuardada = signal<string | null>(null);
  readonly perfil = this.perfilAtual.asReadonly();
  readonly semAcesso = this.semAcessoAtual.asReadonly();
  readonly carregando = signal(false).asReadonly();
  readonly papel = computed<Papel | null>(() => this.perfilAtual()?.papel ?? null);
  readonly autenticado = computed(() => this.perfilAtual() !== null);
  readonly sessao = computed(() => {
    const p = this.perfilAtual();
    return p ? { usuarioId: p.id, email: p.email } : null;
  });
  readonly iniciais = computed(() => (this.perfilAtual() ? 'XY' : ''));

  readonly init = vi.fn(async () => undefined);
  readonly entrarComGoogle = vi.fn(async (volta?: string | null) => {
    this.voltaGuardada.set(volta ?? null);
  });
  readonly entrarComoMock = vi.fn(async (papel: Papel) => this.perfilAtual.set(PERFIS_MOCK[papel]));
  readonly sair = vi.fn(async () => {
    this.perfilAtual.set(null);
    this.semAcessoAtual.set(false);
  });
  readonly consumirVolta = vi.fn(() => {
    const volta = this.voltaGuardada();
    this.voltaGuardada.set(null);
    return volta;
  });

  comoPapel(papel: Papel | null): this {
    this.perfilAtual.set(papel ? PERFIS_MOCK[papel] : null);
    return this;
  }

  /** Logado com Google, mas sem convite. */
  semConvite(): this {
    this.perfilAtual.set(null);
    this.semAcessoAtual.set(true);
    return this;
  }
}

export function provideAuthFake(papel: Papel | null = null): {
  fake: AuthFacadeFake;
  provider: Provider;
} {
  const fake = new AuthFacadeFake().comoPapel(papel);
  return { fake, provider: { provide: AuthFacade, useValue: fake } };
}
