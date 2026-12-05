import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { injectQueryParamsSync, param } from '@core/routing/query-params-sync';
import { LEVANTAMENTOS } from '@shared/evolucao/evolucao';
import { EvolucaoState } from '@shared/evolucao/evolucao.state';
import { PERIODOS, Periodo } from '@shared/evolucao/historico';
import { EvolucaoViewComponent } from '@shared/evolucao/ui/evolucao-view.component';
import { Levantamento } from '@shared/types/treino';
import { ErrorRetryComponent } from '@shared/ui/feedbacks/error-retry/error-retry.component';
import { SkeletonComponent } from '@shared/ui/feedbacks/skeleton/skeleton.component';

/** Evolução do aluno: E1RM de agachamento, supino e terra (`?levantamento=&periodo=`). */
@Component({
  selector: 'la-evolucao-page',
  imports: [ErrorRetryComponent, EvolucaoViewComponent, SkeletonComponent],
  providers: [EvolucaoState],
  template: `
    @if (state.erro(); as erro) {
      <la-error-retry [erro]="erro" (tentarDeNovo)="state.recarregar()" />
    } @else if (state.dados(); as dados) {
      <la-evolucao-view
        [dados]="dados"
        [levantamento]="filtro.valores().levantamento"
        [periodo]="filtro.valores().periodo"
        (mudarLevantamento)="onLevantamento($event)"
        (mudarPeriodo)="onPeriodo($event)"
      />
    } @else {
      <la-skeleton [quantidade]="3" rotulo="Carregando a evolução…" />
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EvolucaoPage implements OnInit {
  protected readonly state = inject(EvolucaoState);
  protected readonly filtro = injectQueryParamsSync({
    levantamento: param.opcao(LEVANTAMENTOS, 'agachamento'),
    periodo: param.opcao(PERIODOS, '6m'),
  });

  ngOnInit(): void {
    void this.state.carregar(null);
  }

  protected onLevantamento(levantamento: Levantamento): void {
    void this.filtro.atualizar({ levantamento });
  }

  protected onPeriodo(periodo: Periodo): void {
    void this.filtro.atualizar({ periodo });
  }
}
