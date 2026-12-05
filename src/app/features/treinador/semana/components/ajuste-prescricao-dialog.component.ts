import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { CAMPOS_PADRAO } from '@core/config/campos-padrao';
import { ExercicioPrescrito } from '@shared/types/treino';
import { AjustePrescricao } from '../../data/painel.types';
import { CamposPrescricao, camposDaPrescricao, interpretarCampos } from '../../shared/prescricao';

export interface AjusteDialogData {
  /** Sem exercício, o diálogo cadastra um novo. */
  readonly exercicio?: ExercicioPrescrito;
}

const VAZIO: ExercicioPrescrito = {
  id: '',
  posicao: 0,
  nome: '',
  seriesQtd: null,
  seriesTexto: null,
  repsMin: null,
  repsMax: null,
  repsTexto: null,
  cargaKg: null,
  cargaTexto: null,
  rpeMin: null,
  rpeMax: null,
  equipamento: null,
  intervaloTexto: null,
};

/**
 * Ajuste pequeno na prescrição. O treinador escreve como na planilha ("4x8", "6 a 10",
 * "PC", "6-7") e o portal interpreta igual à importação. Fecha com o ajuste (quem grava é a página).
 */
@Component({
  selector: 'la-ajuste-prescricao-dialog',
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ novo ? 'Novo exercício' : 'Ajustar prescrição' }}</h2>
    <form [formGroup]="form" (ngSubmit)="salvar()" novalidate>
      <mat-dialog-content class="campos">
        <p class="ajuda">Escreva como na planilha: 4x8, 6 a 10, PC, 6-7.</p>
        <mat-form-field>
          <mat-label>Exercício</mat-label>
          <input matInput formControlName="nome" cdkFocusInitial />
          @if (erroDe('nome'); as e) {
            <mat-error>{{ e }}</mat-error>
          }
        </mat-form-field>
        <div class="grade">
          <mat-form-field>
            <mat-label>Séries</mat-label>
            <input matInput formControlName="series" />
          </mat-form-field>
          <mat-form-field>
            <mat-label>Repetições</mat-label>
            <input matInput formControlName="reps" />
          </mat-form-field>
          <mat-form-field>
            <mat-label>Peso</mat-label>
            <input matInput formControlName="carga" inputmode="decimal" />
          </mat-form-field>
          <mat-form-field>
            <mat-label>RPE</mat-label>
            <input matInput formControlName="rpe" inputmode="decimal" />
            @if (erroDe('rpe'); as e) {
              <mat-error>{{ e }}</mat-error>
            }
          </mat-form-field>
          <mat-form-field>
            <mat-label>Equipamento</mat-label>
            <input matInput formControlName="equipamento" />
          </mat-form-field>
          <mat-form-field>
            <mat-label>Intervalo</mat-label>
            <input matInput formControlName="intervalo" />
          </mat-form-field>
        </div>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>Cancelar</button>
        <button mat-flat-button type="submit">
          {{ novo ? 'Adicionar exercício' : 'Salvar ajuste' }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    .campos {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }
    .grade {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
      gap: var(--space-3);
    }
    .ajuda {
      color: var(--color-text-secondary);
      font-size: var(--font-sm);
    }
  `,
  providers: [CAMPOS_PADRAO],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AjustePrescricaoDialogComponent {
  private readonly ref =
    inject<MatDialogRef<AjustePrescricaoDialogComponent, AjustePrescricao>>(MatDialogRef);
  private readonly data = inject<AjusteDialogData>(MAT_DIALOG_DATA);
  protected readonly novo = !this.data.exercicio;
  protected readonly form = inject(FormBuilder).nonNullable.group(
    camposDaPrescricao(this.data.exercicio ?? VAZIO),
  );
  private readonly erro = signal<{ campo: keyof CamposPrescricao; mensagem: string } | null>(null);

  protected erroDe(campo: keyof CamposPrescricao): string | null {
    const e = this.erro();
    return e?.campo === campo ? e.mensagem : null;
  }

  protected salvar(): void {
    const r = interpretarCampos(this.form.getRawValue());
    if (!r.ok) {
      this.erro.set({ campo: r.campo, mensagem: r.mensagem });
      const controle = this.form.controls[r.campo];
      controle.setErrors({ invalido: true });
      controle.markAsTouched();
      return;
    }
    this.ref.close(r.ajuste);
  }
}
