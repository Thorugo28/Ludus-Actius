import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { AlteracaoSerie, SerieRealizada } from '@shared/types/treino';
import { cargaParaCampo, formatarNumero, lerCarga, lerReps } from '@shared/utils/cargas';
import { StatusSync } from '../../data/treino-do-dia.state';

const STATUS: Readonly<Record<StatusSync, { icone: string; texto: string }>> = {
  salvando: { icone: 'sync', texto: 'Salvando' },
  salvo: { icone: 'cloud_done', texto: 'Salvo' },
  pendente: { icone: 'cloud_off', texto: 'Não enviado' },
};

/**
 * Série N: peso + reps + "feita" + estado do autosave.
 * Campos vazios mostram a prescrição como dica; marcar "feita" numa série vazia
 * registra o que foi prescrito (um toque só, no meio do treino).
 */
@Component({
  selector: 'la-serie-row',
  imports: [MatIconModule],
  template: `
    <span class="numero" aria-hidden="true">{{ serie().numero }}</span>
    <input
      class="campo"
      type="text"
      inputmode="decimal"
      autocomplete="off"
      [value]="campoCarga()"
      [placeholder]="dicaCarga()"
      [disabled]="desabilitada()"
      [attr.aria-label]="'Peso da série ' + serie().numero + ' de ' + nomeExercicio()"
      (input)="onCarga($event)"
    />
    <input
      class="campo"
      type="text"
      inputmode="numeric"
      autocomplete="off"
      [value]="serie().reps ?? ''"
      [placeholder]="dicaReps()"
      [disabled]="desabilitada()"
      [attr.aria-label]="'Repetições da série ' + serie().numero + ' de ' + nomeExercicio()"
      (input)="onReps($event)"
    />
    <button
      type="button"
      class="feita"
      [class.marcada]="serie().feita"
      [disabled]="desabilitada()"
      [attr.aria-pressed]="serie().feita"
      [attr.aria-label]="'Série ' + serie().numero + ' de ' + nomeExercicio() + ' feita'"
      (click)="onFeita()"
    >
      <mat-icon aria-hidden="true">check</mat-icon>
    </button>
    <span [class]="'status ' + (status() ?? '')">
      @if (aparenciaStatus(); as a) {
        <mat-icon aria-hidden="true">{{ a.icone }}</mat-icon>
        <span class="visually-hidden">{{ a.texto }}</span>
      }
    </span>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: var(--space-6) minmax(0, 1fr) minmax(0, 1fr) var(--touch-target) var(
          --icon-sm
        );
      gap: var(--space-2);
      align-items: center;
    }
    .numero {
      font-size: var(--font-sm);
      font-weight: var(--font-weight-semibold);
      color: var(--color-text-body);
      text-align: center;
    }
    .campo {
      width: 100%;
      height: var(--touch-target);
      padding: 0 var(--space-2);
      border: var(--border-width-thin) solid var(--color-border-default);
      border-radius: var(--radius-md);
      background: var(--color-bg-field);
      color: var(--color-text-heading);
      font-weight: var(--font-weight-semibold);
      font-variant-numeric: tabular-nums;
    }
    .campo::placeholder {
      color: var(--color-text-secondary);
      font-weight: var(--font-weight-regular);
    }
    .campo:disabled {
      background: var(--color-bg-muted);
    }
    .feita {
      display: grid;
      place-items: center;
      width: var(--touch-target);
      height: var(--touch-target);
      padding: 0;
      border: var(--border-width-thin) solid var(--color-border-default);
      border-radius: var(--radius-md);
      background: var(--color-bg-field);
      color: var(--color-border-strong);
      cursor: pointer;
    }
    .feita.marcada {
      background: var(--status-success-fill);
      border-color: var(--status-success-fill);
      color: var(--color-text-on-brand);
    }
    .feita:disabled {
      cursor: not-allowed;
      opacity: 0.5;
    }
    .status {
      display: grid;
      place-items: center;
      color: var(--color-text-secondary);
    }
    .status mat-icon {
      width: var(--icon-sm);
      height: var(--icon-sm);
      font-size: var(--icon-sm);
    }
    .status.salvo {
      color: var(--status-success);
    }
    .status.pendente {
      color: var(--status-warning);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SerieRowComponent {
  readonly serie = input.required<SerieRealizada>();
  readonly nomeExercicio = input.required<string>();
  /** O que foi prescrito, usado como dica e ao marcar "feita" numa série vazia. */
  readonly sugestao = input<AlteracaoSerie>({});
  readonly dicaRepeticoes = input<string | null>(null);
  readonly status = input<StatusSync>();
  readonly desabilitada = input(false);
  readonly alterada = output<AlteracaoSerie>();

  protected readonly campoCarga = computed(() =>
    cargaParaCampo(this.serie().cargaKg, this.serie().cargaTexto),
  );
  protected readonly dicaCarga = computed(() => {
    const { cargaKg, cargaTexto } = this.sugestao();
    if (cargaKg !== null && cargaKg !== undefined) return formatarNumero(cargaKg);
    return cargaTexto || 'kg';
  });
  protected readonly dicaReps = computed(() => this.dicaRepeticoes() ?? 'reps');
  protected readonly aparenciaStatus = computed(() => {
    const s = this.status();
    return s ? STATUS[s] : null;
  });

  protected onCarga(evento: Event): void {
    this.alterada.emit(lerCarga((evento.target as HTMLInputElement).value));
  }

  protected onReps(evento: Event): void {
    this.alterada.emit({ reps: lerReps((evento.target as HTMLInputElement).value) });
  }

  protected onFeita(): void {
    const serie = this.serie();
    if (serie.feita) {
      this.alterada.emit({ feita: false });
      return;
    }
    const sugestao = this.sugestao();
    const semCarga = serie.cargaKg === null && !serie.cargaTexto;
    this.alterada.emit({
      feita: true,
      ...(semCarga
        ? { cargaKg: sugestao.cargaKg ?? null, cargaTexto: sugestao.cargaTexto ?? null }
        : {}),
      ...(serie.reps === null && sugestao.reps != null ? { reps: sugestao.reps } : {}),
    });
  }
}
