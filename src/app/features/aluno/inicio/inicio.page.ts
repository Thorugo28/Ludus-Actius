import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ROTAS } from '@core/routing/route-paths';
import { EmptyStateComponent } from '@shared/ui/feedbacks/empty-state/empty-state.component';
import { ErrorRetryComponent } from '@shared/ui/feedbacks/error-retry/error-retry.component';
import { SkeletonComponent } from '@shared/ui/feedbacks/skeleton/skeleton.component';
import { SemanaState } from '../data/semana.state';
import { DiaCardComponent } from './components/dia-card.component';

/** Início do aluno: semana atual com Dia 1…N e o objetivo do ciclo. */
@Component({
  selector: 'la-inicio-page',
  imports: [DiaCardComponent, EmptyStateComponent, ErrorRetryComponent, SkeletonComponent],
  templateUrl: './inicio.page.html',
  styleUrl: './inicio.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InicioPage implements OnInit {
  private readonly state = inject(SemanaState);

  protected readonly semana = this.state.semana;
  protected readonly isLoading = this.state.isLoading;
  protected readonly error = this.state.error;
  protected readonly carregada = this.state.carregada;
  protected readonly linkDoDia = ROTAS.app.treino;

  ngOnInit(): void {
    void this.state.carregar();
  }

  protected onTentarDeNovo(): void {
    void this.state.carregar();
  }
}
