import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Levantamento } from '@shared/types/treino';
import { SkeletonComponent } from '@shared/ui/feedbacks/skeleton/skeleton.component';
import { SurfaceComponent } from '@shared/ui/primitives/surface/surface.component';
import { formatarNumero } from '@shared/utils/cargas';
import { dataCurta } from '@shared/utils/datas';
import { METODO_E1RM } from '@shared/utils/e1rm';
import {
  LEVANTAMENTOS,
  NOMES_LEVANTAMENTO,
  ROTULOS_ORIGEM,
  e1rmAtual,
  pontosDoTreinador,
  pontosEstimados,
  resumoEvolucao,
} from '../evolucao';
import { DadosEvolucao, MarcaE1rm } from '../evolucao.types';
import { PERIODOS, Periodo, ROTULOS_PERIODO, filtrarPorPeriodo } from '../historico';
import { EvolucaoChartComponent } from './evolucao-chart.component';

/**
 * Evolução (apresentação): E1RM de agachamento, supino e terra no período.
 * Resumo em texto, gráfico (Chart.js com @defer) e a lista de marcas.
 * O E1RM do treinador (painel ou planilha) vale; o estimado das séries é só referência.
 */
@Component({
  selector: 'la-evolucao-view',
  imports: [
    MatButtonModule,
    MatIconModule,
    EvolucaoChartComponent,
    SkeletonComponent,
    SurfaceComponent,
  ],
  templateUrl: './evolucao-view.component.html',
  styleUrl: './evolucao-ui.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EvolucaoViewComponent {
  readonly dados = input.required<DadosEvolucao>();
  readonly levantamento = input.required<Levantamento>();
  readonly periodo = input.required<Periodo>();
  /** Painel: mostra o botão de apagar nas marcas informadas pelo treinador. */
  readonly podeEditar = input(false);
  readonly idBase = input('evolucao');
  /** Data de hoje (testes). */
  readonly hoje = input<Date>(new Date());

  readonly mudarLevantamento = output<Levantamento>();
  readonly mudarPeriodo = output<Periodo>();
  readonly removerMarca = output<MarcaE1rm>();

  protected readonly levantamentos = LEVANTAMENTOS;
  protected readonly nomes = NOMES_LEVANTAMENTO;
  protected readonly periodos = PERIODOS;
  protected readonly rotulosPeriodo = ROTULOS_PERIODO;
  protected readonly rotulosOrigem = ROTULOS_ORIGEM;
  protected readonly metodo = METODO_E1RM;
  protected readonly dataCurta = dataCurta;
  protected readonly kg = formatarNumero;

  protected readonly treinador = computed(() =>
    filtrarPorPeriodo(
      pontosDoTreinador(this.dados().marcas, this.levantamento()),
      this.periodo(),
      this.hoje(),
    ),
  );
  protected readonly estimados = computed(() =>
    filtrarPorPeriodo(
      pontosEstimados(this.dados().registros, this.levantamento()),
      this.periodo(),
      this.hoje(),
    ),
  );
  protected readonly atual = computed(() => e1rmAtual(this.treinador(), this.estimados()));
  protected readonly resumo = computed(() =>
    resumoEvolucao(this.levantamento(), this.treinador(), this.estimados()),
  );
  /** Marcas do período, da mais nova para a mais antiga. */
  protected readonly marcas = computed(() => [...this.treinador()].reverse().map((p) => p.marca));
  protected readonly temGrafico = computed(
    () => this.treinador().length + this.estimados().length > 1,
  );

  protected onLevantamento(l: Levantamento): void {
    this.mudarLevantamento.emit(l);
  }

  protected onPeriodo(valor: string): void {
    this.mudarPeriodo.emit(valor as Periodo);
  }
}
