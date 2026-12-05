import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
} from '@angular/core';
import { ChartConfiguration } from 'chart.js';
import { BaseChartDirective, provideCharts, withDefaultRegisterables } from 'ng2-charts';
import { formatarNumero } from '@shared/utils/cargas';
import { dataCurta } from '@shared/utils/datas';
import { PontoEstimado, PontoTreinador } from '../evolucao';

function ms(data: string): number {
  return new Date(`${data}T12:00:00`).getTime();
}

/**
 * Gráfico de E1RM ao longo do tempo (Chart.js, só carrega na Evolução via `@defer`).
 * Linha cheia vermelha = E1RM do treinador; tracejada cinza = estimado das séries.
 * O resumo em texto fica fora (na tela), então o canvas é decorativo para leitor de tela.
 */
@Component({
  selector: 'la-evolucao-chart',
  imports: [BaseChartDirective],
  // Registrado aqui (e não no app) para o Chart.js ficar no pedaço carregado pelo @defer.
  providers: [provideCharts(withDefaultRegisterables())],
  template: `<div class="area">
    <canvas
      baseChart
      [type]="'line'"
      [data]="dados()"
      [options]="opcoes()"
      aria-hidden="true"
    ></canvas>
  </div>`,
  styles: `
    :host {
      display: block;
    }
    .area {
      position: relative;
      height: var(--grafico-altura, 16rem);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EvolucaoChartComponent {
  readonly treinador = input.required<readonly PontoTreinador[]>();
  readonly estimados = input.required<readonly PontoEstimado[]>();

  private readonly host = inject(ElementRef<HTMLElement>);

  private cor(token: string): string {
    return getComputedStyle(this.host.nativeElement).getPropertyValue(token).trim() || 'gray';
  }

  private readonly semMovimento =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  protected readonly dados = computed<ChartConfiguration<'line'>['data']>(() => {
    const vermelho = this.cor('--color-brand-text');
    const cinza = this.cor('--color-text-secondary');
    return {
      datasets: [
        {
          label: 'E1RM do treinador',
          data: this.treinador().map((p) => ({ x: ms(p.data), y: p.e1rmKg })),
          borderColor: vermelho,
          backgroundColor: vermelho,
          borderWidth: 3,
          pointRadius: 4,
          tension: 0,
        },
        {
          label: 'Estimado das séries (referência)',
          data: this.estimados().map((p) => ({ x: ms(p.data), y: p.e1rmKg })),
          borderColor: cinza,
          backgroundColor: cinza,
          borderDash: [6, 4],
          borderWidth: 2,
          pointRadius: 3,
          tension: 0.2,
        },
      ],
    };
  });

  protected readonly opcoes = computed<ChartConfiguration<'line'>['options']>(() => {
    const texto = this.cor('--color-text-subtle');
    const grade = this.cor('--color-border-subtle');
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: this.semMovimento ? false : undefined,
      interaction: { mode: 'nearest', intersect: false },
      scales: {
        x: {
          type: 'linear',
          ticks: {
            color: texto,
            maxTicksLimit: 6,
            callback: (v) => dataCurta(new Date(Number(v)).toISOString()).slice(0, 5),
          },
          grid: { color: grade },
        },
        y: {
          ticks: { color: texto, callback: (v) => `${formatarNumero(Number(v))} kg` },
          grid: { color: grade },
        },
      },
      plugins: {
        legend: { labels: { color: texto, usePointStyle: true } },
        tooltip: {
          callbacks: {
            title: (itens) => dataCurta(new Date(Number(itens[0]?.parsed.x)).toISOString()),
            label: (item) => `${item.dataset.label}: ${formatarNumero(Number(item.parsed.y))} kg`,
          },
        },
      },
    };
  });
}
