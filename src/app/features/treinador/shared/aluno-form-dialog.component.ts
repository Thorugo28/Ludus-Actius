import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { CAMPOS_PADRAO } from '@core/config/campos-padrao';
import { ErrorAdapter } from '@core/errors/error-adapter';
import { AlunosRepository } from '../data/alunos.repository';
import { AlunoPainel, DadosAluno } from '../data/painel.types';

export interface AlunoFormDialogData {
  /** Ausente = novo aluno (convite). */
  readonly aluno?: AlunoPainel;
}

/** "82,4" → 82.4; vazio → null; inválido → undefined. */
export function lerPesoCorporal(texto: string): number | null | undefined {
  const t = texto.trim();
  if (t === '') return null;
  if (!/^\d{1,3}(?:[.,]\d{1,2})?$/.test(t)) return undefined;
  return Number(t.replace(',', '.'));
}

/**
 * Novo aluno (convite pelo e-mail Google) ou edição dos dados.
 * Grava pelo repositório e fecha com o aluno atualizado; erro (e-mail repetido) fica no diálogo.
 */
@Component({
  selector: 'la-aluno-form-dialog',
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    ReactiveFormsModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ editando ? 'Editar dados' : 'Novo aluno' }}</h2>
    <form [formGroup]="form" (ngSubmit)="salvar()" novalidate>
      <mat-dialog-content class="campos">
        @if (!editando) {
          <p class="ajuda">
            O aluno entra no portal com a conta Google deste e-mail. O acesso é liberado no primeiro
            login.
          </p>
        }
        <mat-form-field>
          <mat-label>Nome</mat-label>
          <input matInput formControlName="nome" autocomplete="off" cdkFocusInitial />
          @if (form.controls.nome.hasError('required')) {
            <mat-error>Informe o nome.</mat-error>
          }
        </mat-form-field>
        <mat-form-field>
          <mat-label>E-mail Google</mat-label>
          <input matInput type="email" formControlName="email" autocomplete="off" />
          @if (form.controls.email.hasError('required')) {
            <mat-error>Informe o e-mail.</mat-error>
          } @else if (form.controls.email.hasError('email')) {
            <mat-error>E-mail inválido.</mat-error>
          }
          @if (editando && aluno?.vinculado && emailMudou()) {
            <mat-hint
              >Trocar o e-mail desfaz o acesso atual: o aluno entra de novo com a conta
              nova.</mat-hint
            >
          }
        </mat-form-field>
        <div class="dupla">
          <mat-form-field>
            <mat-label>Categoria</mat-label>
            <input matInput formControlName="categoria" placeholder="83kg" />
          </mat-form-field>
          <mat-form-field>
            <mat-label>Peso corporal (kg)</mat-label>
            <input matInput formControlName="peso" inputmode="decimal" />
            @if (form.controls.peso.hasError('peso')) {
              <mat-error>Use um número, como 82,4.</mat-error>
            }
          </mat-form-field>
        </div>
        <mat-form-field>
          <mat-label>Observações</mat-label>
          <textarea matInput formControlName="observacoes" rows="3"></textarea>
        </mat-form-field>
        @if (erro(); as e) {
          <p class="erro" role="alert"><mat-icon aria-hidden="true">error</mat-icon>{{ e }}</p>
        }
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close [disabled]="salvando()">Cancelar</button>
        <button mat-flat-button type="submit" [disabled]="salvando()">
          {{ salvando() ? 'Salvando…' : editando ? 'Salvar' : 'Cadastrar aluno' }}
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
    .dupla {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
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
export class AlunoFormDialogComponent {
  private readonly repo = inject(AlunosRepository);
  private readonly ref = inject<MatDialogRef<AlunoFormDialogComponent, AlunoPainel>>(MatDialogRef);
  protected readonly aluno = inject<AlunoFormDialogData>(MAT_DIALOG_DATA, { optional: true })
    ?.aluno;
  protected readonly editando = !!this.aluno;
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nome: [this.aluno?.nome ?? '', Validators.required],
    email: [this.aluno?.email ?? '', [Validators.required, Validators.email]],
    categoria: [this.aluno?.categoria ?? ''],
    peso: [
      this.aluno?.pesoCorporal == null ? '' : String(this.aluno.pesoCorporal).replace('.', ','),
      (c: { value: string }) => (lerPesoCorporal(c.value) === undefined ? { peso: true } : null),
    ],
    observacoes: [this.aluno?.observacoes ?? ''],
  });

  protected emailMudou(): boolean {
    return this.form.controls.email.value.trim().toLowerCase() !== this.aluno?.email;
  }

  protected async salvar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const dados: DadosAluno = {
      nome: v.nome,
      email: v.email,
      categoria: v.categoria,
      pesoCorporal: lerPesoCorporal(v.peso) ?? null,
      observacoes: v.observacoes,
    };
    this.salvando.set(true);
    this.erro.set(null);
    try {
      const salvo = this.aluno
        ? await this.repo.alterar(this.aluno.id, dados)
        : await this.repo.convidar(dados);
      this.ref.close(salvo);
    } catch (e) {
      this.erro.set(ErrorAdapter.adapt(e).userMessage);
    } finally {
      this.salvando.set(false);
    }
  }
}
