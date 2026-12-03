import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { VERSAO_APP } from '@core/config/app-version';
import { ROTAS } from '@core/routing/route-paths';
import { LogoComponent } from '../../primitives/logo/logo.component';

/** Site público: cabeçalho escuro com logo e "Entrar", conteúdo e rodapé escuro. */
@Component({
  selector: 'la-site-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatButtonModule, LogoComponent],
  templateUrl: './site-layout.component.html',
  styleUrl: './site-layout.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteLayoutComponent {
  protected readonly rotas = ROTAS;
  protected readonly versao = VERSAO_APP;
  protected readonly ano = new Date().getFullYear();
}
