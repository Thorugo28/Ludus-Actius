import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import {
  IsActiveMatchOptions,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter } from 'rxjs';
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
  /** Link de seção só fica ativo na home com o mesmo fragmento (#contato). */
  protected readonly ativoNaSecao: IsActiveMatchOptions = {
    paths: 'exact',
    fragment: 'exact',
    queryParams: 'ignored',
    matrixParams: 'ignored',
  };
  protected readonly versao = VERSAO_APP;
  protected readonly ano = new Date().getFullYear();

  private readonly conteudo = viewChild.required<ElementRef<HTMLElement>>('conteudo');

  constructor() {
    // A rolagem mora no .conteudo, não na janela: sem isto, ir do rodapé da home para
    // /privacidade abriria a página já rolada até o fim. Com fragmento (#contato), quem rola é a home.
    inject(Router)
      .events.pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        filter((e) => !e.urlAfterRedirects.includes('#')),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.conteudo().nativeElement.scrollTo?.({ top: 0 }));
  }
}
