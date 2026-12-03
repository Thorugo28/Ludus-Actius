import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

export type MensagemDialogTipo = 'erro' | 'sucesso' | 'confirmacao' | 'perigo';

export interface MensagemDialogData {
  readonly tipo: MensagemDialogTipo;
  readonly titulo: string;
  readonly mensagem: string;
  readonly textoConfirmar?: string;
  readonly textoCancelar?: string;
}

const ICONES: Record<MensagemDialogTipo, string> = {
  erro: 'error',
  sucesso: 'check_circle',
  confirmacao: 'help',
  perigo: 'warning',
};

/** Diálogo padrão usado pelo ModalService (erro, sucesso, confirmação). */
@Component({
  selector: 'la-mensagem-dialog',
  imports: [MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <h2 mat-dialog-title class="titulo">
      <mat-icon aria-hidden="true" [class]="'icone icone-' + data.tipo">{{ icone }}</mat-icon>
      {{ data.titulo }}
    </h2>
    <mat-dialog-content>
      <p>{{ data.mensagem }}</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      @if (temCancelar) {
        <button mat-button type="button" [mat-dialog-close]="false">
          {{ data.textoCancelar ?? 'Cancelar' }}
        </button>
      }
      <button mat-flat-button type="button" [mat-dialog-close]="true" cdkFocusInitial>
        {{ data.textoConfirmar ?? (temCancelar ? 'Confirmar' : 'Ok') }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .titulo {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }
    .icone-erro,
    .icone-perigo {
      color: var(--status-danger);
    }
    .icone-sucesso {
      color: var(--status-success);
    }
    .icone-confirmacao {
      color: var(--color-text-secondary);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MensagemDialogComponent {
  protected readonly data = inject<MensagemDialogData>(MAT_DIALOG_DATA);
  protected readonly icone = ICONES[this.data.tipo];
  protected readonly temCancelar = this.data.tipo === 'confirmacao' || this.data.tipo === 'perigo';
}
