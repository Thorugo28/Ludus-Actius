import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';

export interface Migalha {
  readonly rotulo: string;
  readonly url: string;
}

/** Monta as migalhas a partir de `data: { breadcrumb: '…' }` das rotas ativas. */
export function montarMigalhas(raiz: ActivatedRouteSnapshot): Migalha[] {
  const migalhas: Migalha[] = [];
  const segmentos: string[] = [];
  let atual: ActivatedRouteSnapshot | null = raiz;
  while (atual) {
    segmentos.push(...atual.url.map((s) => s.path));
    const rotulo: unknown = atual.data['breadcrumb'];
    const url = '/' + segmentos.join('/');
    if (typeof rotulo === 'string' && rotulo && migalhas.at(-1)?.url !== url) {
      migalhas.push({ rotulo, url });
    }
    atual = atual.firstChild;
  }
  return migalhas;
}

/** Breadcrumb do painel do treinador. */
@Component({
  selector: 'la-breadcrumb',
  imports: [RouterLink],
  template: `
    @if (migalhas().length > 1) {
      <nav aria-label="Você está em">
        <ol class="lista">
          @for (m of migalhas(); track m.url; let ultimo = $last) {
            <li class="item">
              @if (ultimo) {
                <span aria-current="page">{{ m.rotulo }}</span>
              } @else {
                <a [routerLink]="m.url">{{ m.rotulo }}</a>
                <span class="separador" aria-hidden="true">/</span>
              }
            </li>
          }
        </ol>
      </nav>
    }
  `,
  styles: `
    .lista {
      list-style: none;
      margin: 0 0 var(--space-3);
      padding: 0;
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-1);
      font-size: var(--font-sm);
      color: var(--color-text-secondary);
    }
    .item {
      display: flex;
      gap: var(--space-1);
    }
    a {
      color: var(--color-text-secondary);
    }
    a:hover {
      color: var(--color-brand-text);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BreadcrumbComponent {
  private readonly router = inject(Router);
  private readonly navegacao = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.router.routerState.snapshot.root),
    ),
    { initialValue: this.router.routerState.snapshot.root },
  );

  protected readonly migalhas = computed(() => montarMigalhas(this.navegacao()));
}
