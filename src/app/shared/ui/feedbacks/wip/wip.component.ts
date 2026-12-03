import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/** Tela ainda não construída. A rota existe e mostra o layout certo. */
@Component({
  selector: 'la-wip',
  imports: [MatIconModule],
  template: `
    <mat-icon class="icone" aria-hidden="true">construction</mat-icon>
    <h2 class="titulo">{{ titulo() }}</h2>
    <p class="mensagem">{{ descricao() }}</p>
    @if (etapa()) {
      <p class="etapa">Prevista para a etapa {{ etapa() }} do roadmap.</p>
    }
  `,
  styleUrl: '../feedback.css',
  styles: `
    .etapa {
      font-size: var(--font-sm);
      color: var(--color-text-secondary);
      background: var(--color-bg-muted);
      border-radius: var(--radius-full);
      padding: var(--space-1) var(--space-3);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WipComponent {
  readonly titulo = input.required<string>();
  readonly descricao = input('Esta tela ainda está em construção.');
  readonly etapa = input<number>();
}
