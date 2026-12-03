import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type SurfaceElevation = 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type SurfacePadding = 'none' | 'sm' | 'md' | 'lg';

/** Cartão base. Nunca define largura, margem ou posição (03-design-system §7.1). */
@Component({
  selector: 'la-surface',
  template: '<ng-content />',
  styles: `
    :host {
      display: block;
      background: var(--color-bg-surface);
      border: var(--border-width-thin) solid var(--color-border-default);
      border-radius: var(--radius-lg);
      box-shadow: var(--sombra, none);
      padding: var(--preenchimento, var(--space-4));
    }
    :host(.p-none) {
      --preenchimento: 0;
    }
    :host(.p-sm) {
      --preenchimento: var(--space-3);
    }
    :host(.p-lg) {
      --preenchimento: var(--space-6);
    }
    :host(.e-xs) {
      --sombra: var(--shadow-xs);
    }
    :host(.e-sm) {
      --sombra: var(--shadow-sm);
    }
    :host(.e-md) {
      --sombra: var(--shadow-md);
    }
    :host(.e-lg) {
      --sombra: var(--shadow-lg);
    }
    :host(.e-xl) {
      --sombra: var(--shadow-xl);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': "'e-' + elevation() + ' p-' + padding()" },
})
export class SurfaceComponent {
  readonly elevation = input<SurfaceElevation>('none');
  readonly padding = input<SurfacePadding>('md');
}
