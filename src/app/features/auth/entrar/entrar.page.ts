import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { AuthFacade } from '@core/auth/auth.facade';
import { areaDoPapel } from '@core/auth/auth.guards';
import { Papel } from '@core/auth/auth.types';
import { ErrorAdapter } from '@core/errors/error-adapter';
import { destinoSeguro, ROTAS } from '@core/routing/route-paths';
import { LogoComponent } from '@shared/ui/primitives/logo/logo.component';

/** Mensagens para `?erro=` vindo do retorno do Google (AuthCallbackPage). */
const ERROS_LOGIN: Readonly<Record<string, string>> = {
  cancelado: 'O login com Google foi cancelado. Tente de novo quando quiser.',
  falhou: 'Não foi possível entrar com o Google. Tente de novo em instantes.',
};

/**
 * Login com Google (Supabase Auth, PKCE). No modo demonstração (`npm run start:demo`)
 * mostra também a escolha de perfil, sem Supabase.
 */
@Component({
  selector: 'la-entrar-page',
  imports: [MatButtonModule, MatIconModule, RouterLink, LogoComponent],
  templateUrl: './entrar.page.html',
  styleUrl: './entrar.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EntrarPage {
  protected readonly auth = inject(AuthFacade);
  private readonly router = inject(Router);

  /** `?volta=` vindo do authGuard (component input binding). */
  readonly volta = input<string>(); // nome igual a PARAM_VOLTA
  /** `?erro=` vindo do retorno do Google. */
  readonly erro = input<string>();

  protected readonly rotas = ROTAS;
  protected readonly redirecionando = signal(false);
  protected readonly falha = signal<string | null>(null);

  protected mensagemErro(): string | null {
    const erro = this.erro();
    return this.falha() ?? (erro ? (ERROS_LOGIN[erro] ?? ERROS_LOGIN['falhou']) : null);
  }

  protected async onEntrarComGoogle(): Promise<void> {
    this.falha.set(null);
    this.redirecionando.set(true);
    try {
      await this.auth.entrarComGoogle(destinoSeguro(this.volta()));
      // Daqui o navegador vai para o Google; a página fica em "Abrindo o Google…".
    } catch (erro) {
      this.redirecionando.set(false);
      this.falha.set(ErrorAdapter.adapt(erro).userMessage);
    }
  }

  protected async onEntrarComo(papel: Papel): Promise<void> {
    await this.auth.entrarComoMock(papel);
    const volta = destinoSeguro(this.volta());
    const area = areaDoPapel(papel);
    const destino = volta && volta.startsWith(area) ? volta : area;
    await this.router.navigateByUrl(destino);
  }
}
