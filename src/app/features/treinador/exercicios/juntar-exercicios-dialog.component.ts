import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { ErrorAdapter } from '@core/errors/error-adapter';
import { CatalogoRepository } from '../data/catalogo.repository';
import { ItemCatalogo } from '../data/catalogo.types';

export interface JuntarExerciciosData {
  readonly origem: ItemCatalogo;
  readonly itens: readonly ItemCatalogo[];
}

/**
 * Junta um exercício com outro: os nomes dos dois passam a contar como um só no
 * histórico. O treinador escolhe o nome que aparece. Fecha com `true` quando salva.
 */
@Component({
  selector: 'la-juntar-exercicios-dialog',
  imports: [MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Juntar “{{ data.origem.nome }}”</h2>
    <form (submit)="salvar($event)" novalidate>
      <mat-dialog-content class="campos">
        <p class="ajuda">
          Use só quando for o mesmo exercício escrito de outro jeito. Variações (barra alta,
          máquina, pausado) devem ficar separadas.
        </p>
        <div>
          <label class="rotulo" for="juntar-destino">Juntar com</label>
          <select id="juntar-destino" class="campo" (change)="onDestino($any($event.target).value)">
            <option value="" [selected]="!destino()">Escolha o exercício…</option>
            @for (i of opcoes(); track i.nomeNormalizado) {
              <option [value]="i.nomeNormalizado" [selected]="i === destino()">
                {{ i.nome }} ({{ i.ocorrencias }})
              </option>
            }
          </select>
        </div>
        @if (destino(); as d) {
          <fieldset class="nomes">
            <legend class="rotulo">Nome que aparece no histórico</legend>
            @for (n of [data.origem.nome, d.nome]; track n) {
              <label class="opcao">
                <input
                  type="radio"
                  name="principal"
                  [value]="n"
                  [checked]="principal() === n"
                  (change)="principal.set(n)"
                />
                {{ n }}
              </label>
            }
          </fieldset>
        }
        @if (erro(); as e) {
          <p class="erro" role="alert">{{ e }}</p>
        }
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>Cancelar</button>
        <button mat-flat-button type="submit" [disabled]="!destino() || salvando()">Juntar</button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    .campos {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }
    .ajuda {
      color: var(--color-text-secondary);
      font-size: var(--font-sm);
    }
    .rotulo {
      display: block;
      font-size: var(--font-sm);
      font-weight: var(--font-weight-medium);
      color: var(--color-text-secondary);
      margin-bottom: var(--space-1);
    }
    .campo {
      width: 100%;
      min-height: var(--space-12);
      padding: var(--space-2) var(--space-3);
      font: inherit;
      color: var(--color-text-body);
      background: var(--color-bg-field);
      border: var(--border-width-thin) solid var(--color-border-strong);
      border-radius: var(--radius-md);
    }
    .nomes {
      margin: 0;
      padding: 0;
      border: 0;
    }
    .opcao {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      min-height: var(--space-10);
    }
    .erro {
      color: var(--color-brand-text);
      font-size: var(--font-sm);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JuntarExerciciosDialogComponent {
  protected readonly data = inject<JuntarExerciciosData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<JuntarExerciciosDialogComponent, boolean>);
  private readonly repo = inject(CatalogoRepository);

  protected readonly destino = signal<ItemCatalogo | null>(null);
  protected readonly principal = signal(this.data.origem.nome);
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);

  protected readonly opcoes = computed(() =>
    [...this.data.itens]
      .filter((i) => i.nomeNormalizado !== this.data.origem.nomeNormalizado)
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
  );

  protected onDestino(chave: string): void {
    const d = this.opcoes().find((i) => i.nomeNormalizado === chave) ?? null;
    this.destino.set(d);
    // Por padrão fica o nome do item que já está no catálogo (ou o mais usado).
    if (d)
      this.principal.set(
        d.id && !this.data.origem.id
          ? d.nome
          : d.ocorrencias > this.data.origem.ocorrencias
            ? d.nome
            : this.data.origem.nome,
      );
  }

  protected async salvar(evento: Event): Promise<void> {
    evento.preventDefault();
    const d = this.destino();
    if (!d) return;
    this.salvando.set(true);
    this.erro.set(null);
    try {
      const nomes = [...this.data.origem.nomes, ...d.nomes].map((n) => n.nomeNormalizado);
      await this.repo.juntar(nomes, this.principal());
      this.ref.close(true);
    } catch (e) {
      this.erro.set(ErrorAdapter.adapt(e).userMessage);
    } finally {
      this.salvando.set(false);
    }
  }
}
