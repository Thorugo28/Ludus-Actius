import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { AuthFacade } from '@core/auth/auth.facade';
import { areaDoPapel } from '@core/auth/auth.guards';
import { Papel } from '@core/auth/auth.types';
import { destinoSeguro, ROTAS } from '@core/routing/route-paths';
import { LogoComponent } from '@shared/ui/primitives/logo/logo.component';

/**
 * Login. O botão do Google fica desabilitado até a etapa 3 (Supabase Auth);
 * por enquanto o papel é escolhido na própria tela (AuthFacade falsa).
 */
@Component({
  selector: 'la-entrar-page',
  imports: [MatButtonModule, MatIconModule, RouterLink, LogoComponent],
  templateUrl: './entrar.page.html',
  styleUrl: './entrar.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EntrarPage {
  private readonly auth = inject(AuthFacade);
  private readonly router = inject(Router);

  /** `?volta=` vindo do authGuard (component input binding). */
  readonly volta = input<string>(); // nome igual a PARAM_VOLTA

  protected readonly rotas = ROTAS;

  protected async onEntrarComo(papel: Papel): Promise<void> {
    await this.auth.entrarComoMock(papel);
    const volta = destinoSeguro(this.volta());
    const area = areaDoPapel(papel);
    const destino = volta && volta.startsWith(area) ? volta : area;
    await this.router.navigateByUrl(destino);
  }
}
