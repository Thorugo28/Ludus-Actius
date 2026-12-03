import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

export type StatusChipTom = 'sucesso' | 'aviso' | 'perigo' | 'info' | 'neutro';

/** Status com ícone + texto (nunca só cor). */
@Component({
  selector: 'la-status-chip',
  imports: [MatIconModule],
  template: `
    @if (icone(); as i) {
      <mat-icon class="icone" aria-hidden="true">{{ i }}</mat-icon>
    }
    <span>{{ texto() }}</span>
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: var(--space-1);
      white-space: nowrap;
      font-size: var(--font-xs);
      font-weight: var(--font-weight-semibold);
      line-height: var(--lh-snug);
      padding: var(--space-0-5) var(--space-2);
      border-radius: var(--radius-full);
      background: var(--color-bg-muted);
      color: var(--color-text-secondary);
    }
    :host(.tom-sucesso) {
      background: var(--status-success-bg);
      color: var(--status-success);
    }
    :host(.tom-aviso) {
      background: var(--status-warning-bg);
      color: var(--status-warning);
    }
    :host(.tom-perigo) {
      background: var(--status-danger-bg);
      color: var(--status-danger);
    }
    :host(.tom-info) {
      background: var(--status-info-bg);
      color: var(--status-info);
    }
    .icone {
      width: var(--font-sm);
      height: var(--font-sm);
      font-size: var(--font-sm);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': "'tom-' + tom()" },
})
export class StatusChipComponent {
  readonly texto = input.required<string>();
  readonly tom = input<StatusChipTom>('neutro');
  readonly icone = input<string>();
}
