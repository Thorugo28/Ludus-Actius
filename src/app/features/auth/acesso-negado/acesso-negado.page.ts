import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthFacade } from '@core/auth/auth.facade';
import { ROTAS } from '@core/routing/route-paths';
import { AccessDeniedComponent } from '@shared/ui/feedbacks/access-denied/access-denied.component';

/** E-mail sem convite: recusado pelo hook do banco ou logado sem papel (meu_acesso). */
@Component({
  selector: 'la-acesso-negado-page',
  imports: [AccessDeniedComponent],
  template: `<main id="conteudo" class="tela">
    <la-access-denied (trocarConta)="onTrocarConta()" />
  </main>`,
  styles: `
    .tela {
      height: 100%;
      overflow-y: auto;
      display: grid;
      place-items: center;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AcessoNegadoPage {
  private readonly auth = inject(AuthFacade);
  private readonly router = inject(Router);

  protected async onTrocarConta(): Promise<void> {
    await this.auth.sair();
    await this.router.navigateByUrl(ROTAS.entrar);
  }
}
