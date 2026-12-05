import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { AuthFacade } from '@core/auth/auth.facade';
import { PageTitleStrategy } from '@core/routing/page-title.strategy';
import { ROTAS } from '@core/routing/route-paths';
import { BottomNavComponent } from '../../navigation/bottom-nav/bottom-nav.component';
import { NavItem } from '../../navigation/nav-item/nav-item';
import { LogoComponent } from '../../primitives/logo/logo.component';

export const NAV_ALUNO: readonly NavItem[] = [
  { rota: ROTAS.app.inicio, rotulo: 'Início', icone: 'home', exato: true },
  { rota: ROTAS.app.historico, rotulo: 'Histórico', icone: 'history' },
  { rota: ROTAS.app.evolucao, rotulo: 'Evolução', icone: 'monitoring' },
  { rota: ROTAS.app.informacoes, rotulo: 'Informações', icone: 'info' },
];

/**
 * App do aluno (mobile first): cabeçalho compacto escuro, conteúdo em coluna
 * e barra inferior; no desktop a barra vira trilho lateral.
 */
@Component({
  selector: 'la-app-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    BottomNavComponent,
    LogoComponent,
  ],
  templateUrl: './app-layout.component.html',
  styleUrl: './app-layout.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppLayoutComponent {
  private readonly auth = inject(AuthFacade);
  private readonly router = inject(Router);

  protected readonly titulo = inject(PageTitleStrategy).titulo;
  protected readonly perfil = this.auth.perfil;
  protected readonly iniciais = this.auth.iniciais;
  protected readonly itens = NAV_ALUNO;
  protected readonly rotas = ROTAS;
  /** Treinador que também é aluno volta para o painel pelo menu da conta. */
  protected readonly ehTreinador = this.auth.ehTreinador;

  protected async onSair(): Promise<void> {
    await this.auth.sair();
    await this.router.navigateByUrl(ROTAS.home);
  }
}
