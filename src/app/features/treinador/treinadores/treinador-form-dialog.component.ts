import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { CAMPOS_PADRAO } from '@core/config/campos-padrao';
import { ErrorAdapter } from '@core/errors/error-adapter';
import { DadosTreinador, Treinador } from '../data/painel.types';
import { TreinadoresRepository } from '../data/treinadores.repository';

export interface TreinadorFormDialogData {
  /** Ausente = novo treinador. */
  readonly treinador?: Treinador;
}

/** Adiciona um treinador (e-mail Google) ou altera nome e "treinador mestre". Fecha com true ao salvar. */
@Component({
  selector: 'la-treinador-form-dialog',
  imports: [
    MatButtonModule,
    MatCheckboxModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    ReactiveFormsModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ editando ? 'Editar treinador' : 'Novo treinador' }}</h2>
    <form [formGroup]="form" (ngSubmit)="salvar()" novalidate>
      <mat-dialog-content class="campos">
        @if (!editando) {
          <p class="ajuda">
            A pessoa entra no portal com a conta Google deste e-mail e já cai no painel.
          </p>
        }
        <mat-form-field>
          <mat-label>E-mail Google</mat-label>
          <input matInput type="email" formControlName="email" autocomplete="off" cdkFocusInitial />
          @if (form.controls.email.hasError('required')) {
            <mat-error>Informe o e-mail.</mat-error>
          } @else if (form.controls.email.hasError('email')) {
            <mat-error>E-mail inválido.</mat-error>
          }
        </mat-form-field>
        <mat-form-field>
          <mat-label>Nome</mat-label>
          <input matInput formControlName="nome" autocomplete="off" />
          <mat-hint>Aparece na lista de alunos como responsável.</mat-hint>
        </mat-form-field>
        <mat-checkbox formControlName="admin">
          Treinador mestre (altera todos os alunos e cuida dos treinadores)
        </mat-checkbox>
        @if (erro(); as e) {
          <p class="erro" role="alert"><mat-icon aria-hidden="true">error</mat-icon>{{ e }}</p>
        }
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close [disabled]="salvando()">Cancelar</button>
        <button mat-flat-button type="submit" [disabled]="salvando()">
          {{ salvando() ? 'Salvando…' : editando ? 'Salvar' : 'Adicionar treinador' }}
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
    .ajuda {
      color: var(--color-text-secondary);
      font-size: var(--font-sm);
    }
    .erro {
      display: flex;
      gap: var(--space-2);
      color: var(--status-danger);
    }
  `,
  providers: [CAMPOS_PADRAO],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreinadorFormDialogComponent {
  private readonly repo = inject(TreinadoresRepository);
  private readonly ref = inject<MatDialogRef<TreinadorFormDialogComponent, boolean>>(MatDialogRef);
  protected readonly treinador = inject<TreinadorFormDialogData>(MAT_DIALOG_DATA, {
    optional: true,
  })?.treinador;
  protected readonly editando = !!this.treinador;
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: [
      { value: this.treinador?.email ?? '', disabled: this.editando },
      [Validators.required, Validators.email],
    ],
    nome: [
      this.treinador && this.treinador.nome !== this.treinador.email ? this.treinador.nome : '',
    ],
    admin: [this.treinador?.admin ?? false],
  });

  protected async salvar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const dados: DadosTreinador = { email: v.email, nome: v.nome.trim() || null, admin: v.admin };
    this.salvando.set(true);
    this.erro.set(null);
    try {
      await this.repo.salvar(dados);
      this.ref.close(true);
    } catch (e) {
      this.erro.set(ErrorAdapter.adapt(e).userMessage);
    } finally {
      this.salvando.set(false);
    }
  }
}
