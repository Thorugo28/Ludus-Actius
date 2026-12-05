import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  StatusChipComponent,
  StatusChipTom,
} from '@shared/ui/primitives/status-chip/status-chip.component';
import { SituacaoAluno } from '../data/painel.types';

const CHIPS: Record<SituacaoAluno, { texto: string; tom: StatusChipTom; icone: string }> = {
  ativo: { texto: 'Ativo', tom: 'sucesso', icone: 'check_circle' },
  pendente: { texto: 'Convite pendente', tom: 'info', icone: 'schedule' },
  desativado: { texto: 'Desativado', tom: 'neutro', icone: 'block' },
};

/** Situação do aluno no painel (ativo, convite pendente ou desativado). */
@Component({
  selector: 'la-situacao-chip',
  imports: [StatusChipComponent],
  template: `<la-status-chip [texto]="chip().texto" [tom]="chip().tom" [icone]="chip().icone" />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SituacaoChipComponent {
  readonly situacao = input.required<SituacaoAluno>();
  protected readonly chip = computed(() => CHIPS[this.situacao()]);
}
