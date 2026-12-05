import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { rotuloRpe } from '../../../utils/cargas';

/** RPE alvo ("RPE 7", "RPE 6–7"). Não renderiza nada sem RPE. */
@Component({
  selector: 'la-rpe-badge',
  template: `
    @if (rotulo(); as r) {
      <span
        class="badge"
        [attr.title]="'Esforço alvo: RPE ' + r + ' (veja a escala em Informações)'"
        >RPE {{ r }}</span
      >
    }
  `,
  styles: `
    .badge {
      display: inline-block;
      white-space: nowrap;
      font-size: var(--font-sm);
      font-weight: var(--font-weight-semibold);
      font-variant-numeric: tabular-nums;
      line-height: var(--lh-snug);
      padding: var(--space-0-5) var(--space-2);
      border-radius: var(--radius-sm);
      background: var(--color-bg-emphasis);
      color: var(--color-text-on-emphasis);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RpeBadgeComponent {
  readonly min = input<number | null>(null);
  readonly max = input<number | null>(null);
  protected readonly rotulo = computed(() => rotuloRpe(this.min(), this.max()));
}
