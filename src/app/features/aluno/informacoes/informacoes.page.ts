import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { ErrorRetryComponent } from '@shared/ui/feedbacks/error-retry/error-retry.component';
import { SkeletonComponent } from '@shared/ui/feedbacks/skeleton/skeleton.component';
import { SurfaceComponent } from '@shared/ui/primitives/surface/surface.component';
import { arredondarCarga, formatarNumero } from '@shared/utils/cargas';
import { InformacoesState } from '../data/informacoes.state';
import {
  ESCALA_RPE,
  NOMES_LEVANTAMENTO,
  ORDEM_LEVANTAMENTOS,
  PERCENTUAIS_INTENSIDADE,
} from './referencias';

/** Recomendações, escala de RPE e tabela de intensidade com os kg do E1RM do aluno. */
@Component({
  selector: 'la-informacoes-page',
  imports: [ErrorRetryComponent, SkeletonComponent, SurfaceComponent],
  templateUrl: './informacoes.page.html',
  styleUrl: './informacoes.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InformacoesPage implements OnInit {
  private readonly state = inject(InformacoesState);

  protected readonly informacoes = this.state.informacoes;
  protected readonly error = this.state.error;
  protected readonly escalaRpe = ESCALA_RPE;

  /** Colunas da tabela: só os levantamentos com E1RM conhecido. */
  protected readonly colunas = computed(() => {
    const marcas = this.informacoes()?.marcas ?? [];
    return ORDEM_LEVANTAMENTOS.flatMap((l) => {
      const marca = marcas.find((m) => m.levantamento === l);
      return marca
        ? [{ nome: NOMES_LEVANTAMENTO[l], e1rm: formatarNumero(marca.e1rmKg), kg: marca.e1rmKg }]
        : [];
    });
  });

  protected readonly linhas = computed(() =>
    PERCENTUAIS_INTENSIDADE.map((pct) => ({
      pct,
      cargas: this.colunas().map((c) => formatarNumero(arredondarCarga((c.kg * pct) / 100))),
    })),
  );

  ngOnInit(): void {
    void this.state.carregar();
  }

  protected onTentarDeNovo(): void {
    void this.state.carregar();
  }
}
