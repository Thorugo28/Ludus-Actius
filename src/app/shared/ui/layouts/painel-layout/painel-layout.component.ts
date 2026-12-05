import { BreakpointObserver } from '@angular/cdk/layout';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { AuthFacade } from '@core/auth/auth.facade';
import { ROTAS } from '@core/routing/route-paths';
import { map } from 'rxjs';
import { BreadcrumbComponent } from '../../navigation/breadcrumb/breadcrumb.component';
import { NavItem } from '../../navigation/nav-item/nav-item';
import { SideNavComponent } from '../../navigation/side-nav/side-nav.component';
import { LogoComponent } from '../../primitives/logo/logo.component';

export const NAV_TREINADOR: readonly NavItem[] = [
  { rota: ROTAS.painel.alunos, rotulo: 'Alunos', icone: 'group' },
  { rota: ROTAS.painel.exercicios, rotulo: 'Exercícios', icone: 'fitness_center' },
  { rota: ROTAS.painel.exportar, rotulo: 'Exportar', icone: 'download' },
];

/** Só para o treinador mestre. */
export const NAV_ADMIN: readonly NavItem[] = [
  { rota: ROTAS.painel.treinadores, rotulo: 'Treinadores', icone: 'manage_accounts' },
];

/** Abaixo disso a navegação vira gaveta (03-design-system §6). */
export const PAINEL_CELULAR = '(max-width: 56.1875em)';

/**
 * Painel do treinador: cabeçalho escuro, navegação lateral recolhível
 * (gaveta no celular), breadcrumb e conteúdo. Quem também é aluno vê o atalho "Minha área".
 */
@Component({
  selector: 'la-painel-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    SideNavComponent,
    BreadcrumbComponent,
    LogoComponent,
  ],
  templateUrl: './painel-layout.component.html',
  styleUrl: './painel-layout.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.celular]': 'isCelular()',
    '(keydown.escape)': 'fecharGaveta()',
  },
})
export class PainelLayoutComponent {
  private readonly auth = inject(AuthFacade);
  private readonly router = inject(Router);

  protected readonly isCelular = toSignal(
    inject(BreakpointObserver)
      .observe(PAINEL_CELULAR)
      .pipe(map((estado) => estado.matches)),
    { initialValue: false },
  );
  protected readonly recolhida = signal(false);
  protected readonly gavetaAberta = signal(false);
  protected readonly perfil = this.auth.perfil;
  protected readonly itens = computed(() =>
    this.auth.ehAdmin() ? [...NAV_TREINADOR, ...NAV_ADMIN] : NAV_TREINADOR,
  );
  /** Treinador que também é aluno troca para a área dele. */
  protected readonly ehAluno = this.auth.ehAluno;
  protected readonly rotas = ROTAS;

  /** No celular a navegação some (gaveta fechada); no desktop pode estar recolhida. */
  protected readonly navVisivel = computed(() => !this.isCelular() || this.gavetaAberta());
  protected readonly navRecolhida = computed(() => !this.isCelular() && this.recolhida());
  protected readonly menuExpandido = computed(() =>
    this.isCelular() ? this.gavetaAberta() : !this.recolhida(),
  );

  protected onAlternarMenu(): void {
    if (this.isCelular()) this.gavetaAberta.update((v) => !v);
    else this.recolhida.update((v) => !v);
  }

  protected fecharGaveta(): void {
    this.gavetaAberta.set(false);
  }

  protected async onSair(): Promise<void> {
    await this.auth.sair();
    await this.router.navigateByUrl(ROTAS.home);
  }
}
