import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthFacade } from '@core/auth/auth.facade';
import { areaDoPapel } from '@core/auth/auth.guards';
import { ROTAS } from '@core/routing/route-paths';
import { AuthLoadingComponent } from '@shared/ui/feedbacks/auth-loading/auth-loading.component';

/**
 * Retorno do OAuth. Na etapa 3 o supabase-js troca o `code` pela sessão aqui;
 * por enquanto só redireciona conforme o papel da sessão falsa.
 */
@Component({
  selector: 'la-auth-callback-page',
  imports: [AuthLoadingComponent],
  template: `<main id="conteudo" class="tela"><la-auth-loading /></main>`,
  styles: `
    .tela {
      height: 100%;
      display: grid;
      place-items: center;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthCallbackPage implements OnInit {
  private readonly auth = inject(AuthFacade);
  private readonly router = inject(Router);

  ngOnInit(): void {
    const papel = this.auth.papel();
    void this.router.navigateByUrl(papel ? areaDoPapel(papel) : ROTAS.entrar, { replaceUrl: true });
  }
}
