import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Carregamento de cartões/listas (no lugar de spinner bloqueante). */
@Component({
  selector: 'la-skeleton',
  template: `
    <span class="visually-hidden">{{ rotulo() }}</span>
    @for (i of blocos(); track i) {
      <div class="bloco" aria-hidden="true"></div>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }
    .bloco {
      height: var(--altura, var(--space-20));
      border-radius: var(--radius-lg);
      background: linear-gradient(
        90deg,
        var(--color-border-subtle) 0%,
        var(--color-border-default) 50%,
        var(--color-border-subtle) 100%
      );
      background-size: 200% 100%;
      animation: brilho 1.2s ease-in-out infinite;
    }
    @keyframes brilho {
      from {
        background-position: 100% 0;
      }
      to {
        background-position: -100% 0;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'status', 'aria-live': 'polite' },
})
export class SkeletonComponent {
  readonly quantidade = input(3);
  readonly rotulo = input('Carregando…');
  protected readonly blocos = computed(() =>
    Array.from({ length: this.quantidade() }, (_, i) => i),
  );
}
