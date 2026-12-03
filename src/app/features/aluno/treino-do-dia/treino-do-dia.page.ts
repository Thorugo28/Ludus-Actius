import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { ROTAS } from '@core/routing/route-paths';
import { EmptyStateComponent } from '@shared/ui/feedbacks/empty-state/empty-state.component';
import { ErrorRetryComponent } from '@shared/ui/feedbacks/error-retry/error-retry.component';
import { SkeletonComponent } from '@shared/ui/feedbacks/skeleton/skeleton.component';
import { StatusChipComponent } from '@shared/ui/primitives/status-chip/status-chip.component';
import { FeedbackParaEnviar } from '../data/registro.repository';
import { SemanaState } from '../data/semana.state';
import { TreinoDoDiaState } from '../data/treino-do-dia.state';
import { statusDoDia } from '../data/treino.utils';
import { APARENCIA_STATUS_DIA } from '../shared/status-dia';
import { DiasNavComponent } from './components/dias-nav.component';
import {
  ExercicioAlterado,
  ExercicioCardComponent,
  SerieAlterada,
} from './components/exercicio-card.component';
import { FeedbackSessaoFormComponent } from './components/feedback-sessao-form.component';

/** Treino do dia: prescrição, registro por série (autosave) e feedback da sessão. */
@Component({
  selector: 'la-treino-do-dia-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    DiasNavComponent,
    EmptyStateComponent,
    ErrorRetryComponent,
    ExercicioCardComponent,
    FeedbackSessaoFormComponent,
    SkeletonComponent,
    StatusChipComponent,
  ],
  templateUrl: './treino-do-dia.page.html',
  styleUrl: './treino-do-dia.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreinoDoDiaPage {
  private readonly state = inject(TreinoDoDiaState);
  private readonly semanaState = inject(SemanaState);

  /** Parâmetro de rota `:diaId` (withComponentInputBinding). */
  readonly diaId = input.required<string>();

  protected readonly dia = this.state.dia;
  protected readonly isLoading = this.state.isLoading;
  protected readonly error = this.state.error;
  protected readonly sync = this.state.sync;
  protected readonly naoEnviados = this.state.naoEnviados;
  protected readonly salvando = this.state.salvando;
  protected readonly enviandoFeedback = this.state.enviandoFeedback;
  protected readonly dias = this.semanaState.dias;
  protected readonly rotaInicio = ROTAS.app.inicio;

  /** Só mostra o dia quando ele é o da URL (evita piscar o dia anterior ao trocar). */
  protected readonly diaAtual = computed(() => {
    const dia = this.dia();
    return dia && dia.id === this.diaId() && !this.isLoading() ? dia : null;
  });
  protected readonly aparencia = computed(() => {
    const dia = this.diaAtual();
    return dia ? APARENCIA_STATUS_DIA[statusDoDia(dia)] : null;
  });
  protected readonly naoEncontrado = computed(() => this.error()?.code === 'NAO_ENCONTRADO');

  constructor() {
    // Carrega o dia sempre que o parâmetro da rota muda.
    effect(() => {
      const id = this.diaId();
      untracked(() => {
        void this.state.carregar(id);
        void this.semanaState.carregarSeNecessario();
      });
    });
  }

  protected onSerie(e: SerieAlterada): void {
    this.state.alterarSerie(e.exercicioId, e.numero, e.alteracao);
  }

  protected onAdicionarSerie(exercicioId: string): void {
    this.state.adicionarSerie(exercicioId);
  }

  protected onRemoverSerie(e: { exercicioId: string; numero: number }): void {
    this.state.removerSerie(e.exercicioId, e.numero);
  }

  protected onExercicio(e: ExercicioAlterado): void {
    this.state.alterarExercicio(e.exercicioId, e.alteracao);
  }

  protected onEnviarFeedback(feedback: FeedbackParaEnviar): void {
    void this.state.enviarFeedback(feedback);
  }

  protected onReenviar(): void {
    void this.state.reenviar();
  }

  protected onTentarDeNovo(): void {
    void this.state.carregar(this.diaId());
  }

  protected onIrParaFeedback(): void {
    const alvo = globalThis.document?.getElementById('feedback-do-dia');
    alvo?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    alvo?.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
  }
}
