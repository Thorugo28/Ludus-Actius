import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { IsActiveMatchOptions, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthFacade } from '@core/auth/auth.facade';
import { VERSAO_APP } from '@core/config/app-version';
import { ROTAS, SECOES_SITE } from '@core/routing/route-paths';
import { LogoComponent } from '../../primitives/logo/logo.component';

/**
 * Site público: cabeçalho escuro com logo e "Entrar", conteúdo e rodapé escuro.
 * Logado, o botão vira o caminho de volta para a área ("Minha área" ou "Painel").
 */
@Component({
  selector: 'la-site-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatButtonModule, LogoComponent],
  templateUrl: './site-layout.component.html',
  styleUrl: './site-layout.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteLayoutComponent {
  private readonly auth = inject(AuthFacade);

  protected readonly rotas = ROTAS;
  protected readonly minhaArea = computed(() => {
    switch (this.auth.papel()) {
      case 'aluno':
        return { rota: ROTAS.app.inicio, rotulo: 'Minha área' };
      case 'treinador':
        return { rota: ROTAS.painel.alunos, rotulo: 'Painel' };
      default:
        return null;
    }
  });
  protected readonly secoes = SECOES_SITE;
  /** Link de seção só fica ativo na home com o mesmo fragmento (#sobre, #contato). */
  protected readonly ativoNaSecao: IsActiveMatchOptions = {
    paths: 'exact',
    fragment: 'exact',
    queryParams: 'ignored',
    matrixParams: 'ignored',
  };
  protected readonly versao = VERSAO_APP;
  protected readonly ano = new Date().getFullYear();
}
