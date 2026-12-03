import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

/** Espera do retorno do login Google. */
@Component({
  selector: 'la-auth-loading',
  imports: [MatProgressSpinnerModule],
  template: `
    <mat-progress-spinner mode="indeterminate" diameter="40" aria-label="Carregando" />
    <p class="mensagem" role="status">{{ mensagem() }}</p>
  `,
  styleUrl: '../feedback.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthLoadingComponent {
  readonly mensagem = input('Entrando…');
}
