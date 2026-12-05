import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { injectQueryParamsSync, param } from '@core/routing/query-params-sync';
import { EvolucaoState } from '@shared/evolucao/evolucao.state';
import { PERIODOS, Periodo, filtrarPorPeriodo } from '@shared/evolucao/historico';
import { HistoricoViewComponent } from '@shared/evolucao/ui/historico-view.component';
import { ErrorRetryComponent } from '@shared/ui/feedbacks/error-retry/error-retry.component';
import { SkeletonComponent } from '@shared/ui/feedbacks/skeleton/skeleton.component';

/** Histórico do aluno: séries registradas por exercício e período (`?exercicio=&periodo=`). */
@Component({
  selector: 'la-historico-page',
  imports: [ErrorRetryComponent, HistoricoViewComponent, SkeletonComponent],
  providers: [EvolucaoState],
  template: `
    @if (state.erro(); as erro) {
      <la-error-retry [erro]="erro" (tentarDeNovo)="state.recarregar()" />
    } @else if (state.dados()) {
      <la-historico-view
        [registros]="registros()"
        [exercicio]="filtro.valores().exercicio"
        [periodo]="filtro.valores().periodo"
        (escolherExercicio)="onExercicio($event)"
        (mudarPeriodo)="onPeriodo($event)"
      />
    } @else {
      <la-skeleton [quantidade]="4" rotulo="Carregando o histórico…" />
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoricoPage implements OnInit {
  protected readonly state = inject(EvolucaoState);
  protected readonly filtro = injectQueryParamsSync({
    exercicio: param.texto(),
    periodo: param.opcao(PERIODOS, '3m'),
  });

  protected readonly registros = computed(() =>
    filtrarPorPeriodo(this.state.dados()?.registros ?? [], this.filtro.valores().periodo),
  );

  ngOnInit(): void {
    void this.state.carregar(null);
  }

  protected onExercicio(chave: string): void {
    void this.filtro.atualizar({ exercicio: chave });
  }

  protected onPeriodo(periodo: Periodo): void {
    void this.filtro.atualizar({ periodo });
  }
}
