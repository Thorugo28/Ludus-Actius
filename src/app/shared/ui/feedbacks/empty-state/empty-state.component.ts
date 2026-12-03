import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/** Lista vazia. Ação opcional por projeção (`[acao]`). */
@Component({
  selector: 'la-empty-state',
  imports: [MatIconModule],
  template: `
    <mat-icon class="icone" aria-hidden="true">{{ icone() }}</mat-icon>
    <h2 class="titulo">{{ titulo() }}</h2>
    @if (mensagem()) {
      <p class="mensagem">{{ mensagem() }}</p>
    }
    <div class="acoes"><ng-content select="[acao]" /></div>
  `,
  styleUrl: '../feedback.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateComponent {
  readonly titulo = input.required<string>();
  readonly mensagem = input<string>();
  readonly icone = input('inbox');
}
