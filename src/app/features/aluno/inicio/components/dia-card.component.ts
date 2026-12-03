import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { DiaResumo } from '@shared/types/treino';
import { StatusChipComponent } from '@shared/ui/primitives/status-chip/status-chip.component';
import { APARENCIA_STATUS_DIA } from '../../shared/status-dia';

/** Dia N da semana: exercícios e status. Dia de descanso é um cartão discreto, sem ação. */
@Component({
  selector: 'la-dia-card',
  imports: [RouterLink, MatIconModule, StatusChipComponent],
  template: `
    @if (dia().descanso) {
      <div class="cartao descanso">
        <span class="titulo">Dia {{ dia().numero }}</span>
        <la-status-chip
          [texto]="aparencia().texto"
          [tom]="aparencia().tom"
          [icone]="aparencia().icone"
        />
      </div>
    } @else {
      <a class="cartao" [routerLink]="link()">
        <span class="textos">
          <span class="titulo">Dia {{ dia().numero }}</span>
          <span class="detalhe">{{ rotuloExercicios() }}</span>
        </span>
        <la-status-chip
          [texto]="aparencia().texto"
          [tom]="aparencia().tom"
          [icone]="aparencia().icone"
        />
        <mat-icon class="seta" aria-hidden="true">chevron_right</mat-icon>
      </a>
    }
  `,
  styles: `
    .cartao {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      min-height: var(--space-16);
      padding: var(--space-3) var(--space-4);
      background: var(--color-bg-surface);
      border: var(--border-width-thin) solid var(--color-border-default);
      border-radius: var(--radius-lg);
      color: inherit;
      text-decoration: none;
    }
    a.cartao:hover {
      border-color: var(--color-brand);
    }
    .descanso {
      background: transparent;
      border-style: dashed;
    }
    .textos {
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    .descanso .titulo {
      flex: 1;
      color: var(--color-text-secondary);
    }
    .titulo {
      font-size: var(--font-lg);
      font-weight: var(--font-weight-semibold);
      color: var(--color-text-heading);
    }
    .detalhe {
      font-size: var(--font-sm);
      color: var(--color-text-secondary);
    }
    .seta {
      color: var(--color-text-secondary);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DiaCardComponent {
  readonly dia = input.required<DiaResumo>();
  readonly link = input.required<string>();

  protected readonly aparencia = computed(() => APARENCIA_STATUS_DIA[this.dia().status]);
  protected readonly rotuloExercicios = computed(() => {
    const n = this.dia().qtdExercicios;
    return n === 1 ? '1 exercício' : `${n} exercícios`;
  });
}
