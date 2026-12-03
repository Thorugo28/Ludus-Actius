import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { FeedbackSessao } from '@shared/types/treino';
import { StatusChipComponent } from '@shared/ui/primitives/status-chip/status-chip.component';
import { SurfaceComponent } from '@shared/ui/primitives/surface/surface.component';
import { FeedbackParaEnviar } from '../../data/registro.repository';

type Rascunho = FeedbackParaEnviar;

function rascunhoDe(f: FeedbackSessao | null): Rascunho {
  return {
    satisfacao: f?.satisfacao ?? null,
    dificuldade: f?.dificuldade ?? null,
    incomodo: f?.incomodo ?? null,
    ritmoOk: f?.ritmoOk ?? null,
    texto: f?.texto ?? '',
  };
}

/**
 * As 4 perguntas da planilha (1–5, Sim/Não) + texto livre. Nenhuma é obrigatória.
 * Estado do formulário em signal (linkedSignal a partir do feedback salvo): o
 * ReactiveFormsModule puxaria ~54 kB de @angular/forms para o bundle inicial.
 */
@Component({
  selector: 'la-feedback-sessao-form',
  imports: [MatButtonModule, DatePipe, StatusChipComponent, SurfaceComponent],
  templateUrl: './feedback-sessao-form.component.html',
  styleUrl: './feedback-sessao-form.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FeedbackSessaoFormComponent {
  readonly numeroDia = input.required<number>();
  readonly feedback = input<FeedbackSessao | null>(null);
  readonly enviando = input(false);
  readonly enviar = output<FeedbackParaEnviar>();

  protected readonly escala = [1, 2, 3, 4, 5] as const;
  protected readonly simNao = [
    { valor: true, rotulo: 'Sim' },
    { valor: false, rotulo: 'Não' },
  ] as const;

  protected readonly rascunho = linkedSignal(() => rascunhoDe(this.feedback()));
  protected readonly vazio = computed(() => {
    const r = this.rascunho();
    return (
      r.satisfacao === null &&
      r.dificuldade === null &&
      r.incomodo === null &&
      r.ritmoOk === null &&
      !r.texto.trim()
    );
  });
  protected readonly enviadoEm = computed(() => this.feedback()?.enviadoEm ?? null);

  protected definir<K extends keyof Rascunho>(campo: K, valor: Rascunho[K]): void {
    this.rascunho.update((r) => ({ ...r, [campo]: valor }));
  }

  protected onTexto(evento: Event): void {
    this.definir('texto', (evento.target as HTMLTextAreaElement).value);
  }

  protected onEnviar(evento: Event): void {
    evento.preventDefault();
    if (this.vazio() || this.enviando()) return;
    const r = this.rascunho();
    this.enviar.emit({ ...r, texto: r.texto.trim() });
  }
}
