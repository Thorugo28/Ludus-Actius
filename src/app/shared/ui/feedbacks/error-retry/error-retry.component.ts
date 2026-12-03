import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AppError } from '@core/errors/app-error';

/** Falha de carregamento com "Tentar de novo". */
@Component({
  selector: 'la-error-retry',
  imports: [MatIconModule, MatButtonModule],
  template: `
    <mat-icon class="icone erro" aria-hidden="true">cloud_off</mat-icon>
    <h2 class="titulo">{{ erro().title }}</h2>
    <p class="mensagem" role="alert">{{ erro().userMessage }}</p>
    <div class="acoes">
      <button mat-flat-button type="button" (click)="tentarDeNovo.emit()">Tentar de novo</button>
    </div>
  `,
  styleUrl: '../feedback.css',
  styles: `
    .erro {
      color: var(--status-danger);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorRetryComponent {
  readonly erro = input.required<AppError>();
  readonly tentarDeNovo = output<void>();
}
