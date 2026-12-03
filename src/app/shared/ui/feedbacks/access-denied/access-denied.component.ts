import { ChangeDetectionStrategy, Component, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

/** E-mail sem convite. Não expõe nada do banco; só orienta a falar com o treinador. */
@Component({
  selector: 'la-access-denied',
  imports: [MatIconModule, MatButtonModule],
  template: `
    <mat-icon class="icone" aria-hidden="true">lock</mat-icon>
    <h1 class="titulo">Acesso ainda não liberado</h1>
    <p class="mensagem">
      Sua conta Google não está na lista de alunos. Fale com o seu treinador para receber o convite
      e depois entre de novo.
    </p>
    <div class="acoes">
      <button mat-stroked-button type="button" (click)="trocarConta.emit()">
        Entrar com outra conta
      </button>
    </div>
  `,
  styleUrl: '../feedback.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccessDeniedComponent {
  readonly trocarConta = output<void>();
}
