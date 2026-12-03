import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ROTAS } from '@core/routing/route-paths';
import { DiaResumo, StatusDia } from '@shared/types/treino';

const DETALHE: Readonly<Record<StatusDia, string>> = {
  concluido: '✓ feito',
  'em-andamento': 'em andamento',
  pendente: 'a fazer',
  descanso: 'descanso',
};

/** Troca rápida entre os dias da semana (rola na horizontal no celular). */
@Component({
  selector: 'la-dias-nav',
  imports: [RouterLink],
  template: `
    <nav aria-label="Dias da semana">
      <ul>
        @for (dia of dias(); track dia.id) {
          <li>
            <a
              [routerLink]="link(dia.id)"
              [class.atual]="dia.id === atualId()"
              [attr.aria-current]="dia.id === atualId() ? 'page' : null"
            >
              <strong>Dia {{ dia.numero }}</strong>
              <small>{{ detalhe[dia.status] }}</small>
            </a>
          </li>
        }
      </ul>
    </nav>
  `,
  styles: `
    ul {
      display: flex;
      gap: var(--space-2);
      margin: 0;
      padding: 0 0 var(--space-1);
      list-style: none;
      overflow-x: auto;
    }
    a {
      display: flex;
      flex-direction: column;
      justify-content: center;
      min-width: 5.25rem;
      min-height: var(--touch-target);
      padding: var(--space-1-5) var(--space-3);
      border: var(--border-width-thin) solid var(--color-border-default);
      border-radius: var(--radius-lg);
      background: var(--color-bg-surface);
      color: var(--color-text-heading);
      text-decoration: none;
      white-space: nowrap;
    }
    a.atual {
      border-color: var(--color-brand);
      box-shadow: inset 0 0 0 var(--border-width-thin) var(--color-brand);
      background: var(--color-bg-selected);
    }
    small {
      font-size: var(--font-xs);
      color: var(--color-text-secondary);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DiasNavComponent {
  readonly dias = input.required<readonly DiaResumo[]>();
  readonly atualId = input<string>();
  protected readonly detalhe = DETALHE;
  protected readonly link = ROTAS.app.treino;
}
