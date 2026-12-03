import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Título de página (Cinzel), subtítulo opcional e ação à direita (`[acao]`). */
@Component({
  selector: 'la-page-header',
  template: `
    <div class="textos">
      <h1 class="titulo">{{ titulo() }}</h1>
      @if (subtitulo()) {
        <p class="subtitulo">{{ subtitulo() }}</p>
      }
    </div>
    <div class="acao"><ng-content select="[acao]" /></div>
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      margin-bottom: var(--space-5);
      position: relative;
    }
    :host(.com-faixas) {
      padding-right: var(--space-16);
    }
    :host(.com-faixas)::after {
      content: '';
      position: absolute;
      inset: 0 0 0 auto;
      width: var(--space-12);
      background: var(--la-stripes);
      opacity: 0.85;
      pointer-events: none;
    }
    .titulo {
      font-family: var(--font-display);
      font-weight: var(--font-weight-bold);
      font-size: var(--font-xl);
      letter-spacing: var(--letter-spacing-display);
      text-transform: uppercase;
    }
    .subtitulo {
      margin-top: var(--space-1);
      color: var(--color-text-secondary);
      font-size: var(--font-sm);
    }
    @media (min-width: 56.25em) {
      .titulo {
        font-size: var(--font-2xl);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.com-faixas]': 'faixas()' },
})
export class PageHeaderComponent {
  readonly titulo = input.required<string>();
  readonly subtitulo = input<string>();
  /** Mostra as faixas diagonais da marca à direita. */
  readonly faixas = input(false);
}
