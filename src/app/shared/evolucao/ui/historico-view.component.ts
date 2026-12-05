import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { EmptyStateComponent } from '@shared/ui/feedbacks/empty-state/empty-state.component';
import { SurfaceComponent } from '@shared/ui/primitives/surface/surface.component';
import { formatarNumero, rotuloCarga, rotuloReps, rotuloRpe } from '@shared/utils/cargas';
import { dataCurta } from '@shared/utils/datas';
import { METODO_E1RM } from '@shared/utils/e1rm';
import { RegistroExercicio } from '../evolucao.types';
import {
  PERIODOS,
  Periodo,
  ROTULOS_PERIODO,
  compararRecentePrimeiro,
  e1rmDoRegistro,
  melhorSerie,
  resumirExercicio,
  resumirGrupos,
  textoSerie,
} from '../historico';

/**
 * Histórico (apresentação): filtros de exercício e período, lista de exercícios
 * e, com um escolhido, cada vez que ele foi feito (prescrição × registro).
 * Usado na área do aluno e no painel (por aluno). Registros já filtrados pelo período.
 */
@Component({
  selector: 'la-historico-view',
  imports: [MatButtonModule, MatIconModule, EmptyStateComponent, SurfaceComponent],
  templateUrl: './historico-view.component.html',
  styleUrl: './evolucao-ui.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoricoViewComponent {
  /** Todos os registros do período (o filtro de período é do container). */
  readonly registros = input.required<readonly RegistroExercicio[]>();
  /** Chave do grupo escolhido (`?exercicio=`), ou vazio para a lista. */
  readonly exercicio = input('');
  readonly periodo = input.required<Periodo>();
  /** Id para os rótulos (dois históricos na mesma página não colidem). */
  readonly idBase = input('historico');

  readonly escolherExercicio = output<string>();
  readonly mudarPeriodo = output<Periodo>();

  protected readonly periodos = PERIODOS;
  protected readonly rotulosPeriodo = ROTULOS_PERIODO;
  protected readonly metodo = METODO_E1RM;
  protected readonly dataCurta = dataCurta;
  protected readonly kg = formatarNumero;
  protected readonly textoSerie = textoSerie;

  protected readonly grupos = computed(() => resumirGrupos(this.registros()));

  protected readonly escolhido = computed(
    () => this.grupos().find((g) => g.grupo.chave === this.exercicio()) ?? null,
  );

  protected readonly sessoes = computed(() =>
    this.registros()
      .filter((r) => r.grupo.chave === this.exercicio())
      .sort(compararRecentePrimeiro)
      .map((r) => ({
        r,
        melhor: melhorSerie(r.series),
        e1rm: e1rmDoRegistro(r),
        prescricao: this.textoPrescricao(r),
      })),
  );

  protected readonly resumo = computed(() => resumirExercicio(this.sessoes().map((s) => s.r)));

  /** "4 × 5 · RPE 7–8 · 140 kg" */
  private textoPrescricao(r: RegistroExercicio): string {
    const p = r.prescricao;
    const series = p.seriesQtd ?? p.seriesTexto;
    const reps = rotuloReps(p.repsMin, p.repsMax, p.repsTexto);
    const partes = [
      series !== null && reps ? `${series} × ${reps}` : reps ? `${reps} reps` : null,
      rotuloRpe(p.rpeMin, p.rpeMax) ? `RPE ${rotuloRpe(p.rpeMin, p.rpeMax)}` : null,
      rotuloCarga(p.cargaKg, p.cargaTexto),
    ];
    return partes.filter(Boolean).join(' · ');
  }

  protected onExercicio(valor: string): void {
    this.escolherExercicio.emit(valor);
  }

  protected onPeriodo(valor: string): void {
    this.mudarPeriodo.emit(valor as Periodo);
  }
}
