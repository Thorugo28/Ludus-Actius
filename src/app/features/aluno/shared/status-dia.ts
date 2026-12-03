import { StatusDia } from '@shared/types/treino';
import { StatusChipTom } from '@shared/ui/primitives/status-chip/status-chip.component';

/** Como cada status do dia aparece (ícone + texto, nunca só cor). */
export const APARENCIA_STATUS_DIA: Readonly<
  Record<StatusDia, { texto: string; tom: StatusChipTom; icone: string }>
> = {
  concluido: { texto: 'Feedback enviado', tom: 'sucesso', icone: 'check_circle' },
  'em-andamento': { texto: 'Em andamento', tom: 'aviso', icone: 'timelapse' },
  pendente: { texto: 'A fazer', tom: 'neutro', icone: 'radio_button_unchecked' },
  descanso: { texto: 'Descanso', tom: 'info', icone: 'bedtime' },
};
