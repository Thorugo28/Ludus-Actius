import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Dado do controlador nas páginas legais: mostra o valor ou "a definir" destacado. */
@Component({
  selector: 'la-campo-legal',
  template: `@if (valor(); as v) {
      {{ v }}
    } @else {
      <mark class="pendente">a definir</mark>
    }`,
  styles: `
    .pendente {
      background: var(--color-bg-selected);
      color: var(--color-brand-text);
      border-radius: var(--radius-sm);
      padding-inline: var(--space-1);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CampoLegalComponent {
  readonly valor = input.required<string | null>();
}
