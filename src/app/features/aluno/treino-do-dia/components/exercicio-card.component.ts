import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { AlteracaoExercicio, AlteracaoSerie, ExercicioDoDia } from '@shared/types/treino';
import { RpeBadgeComponent } from '@shared/ui/primitives/rpe-badge/rpe-badge.component';
import { SurfaceComponent } from '@shared/ui/primitives/surface/surface.component';
import { rotuloCarga, rotuloReps } from '@shared/utils/cargas';
import { chaveDaSerie } from '../../data/fila-reenvio';
import { StatusSync } from '../../data/treino-do-dia.state';
import { seriesParaExibir, serieTemRegistro, sugestaoDaSerie } from '../../data/treino.utils';
import { SerieRowComponent } from './serie-row.component';

export interface SerieAlterada {
  readonly exercicioId: string;
  readonly numero: number;
  readonly alteracao: AlteracaoSerie;
}

export interface ExercicioAlterado {
  readonly exercicioId: string;
  readonly alteracao: AlteracaoExercicio;
}

/**
 * Exercício prescrito (somente leitura) + as linhas de série que o aluno registra.
 * Prescrição em texto secundário; registro em destaque.
 */
@Component({
  selector: 'la-exercicio-card',
  imports: [MatIconModule, RpeBadgeComponent, SurfaceComponent, SerieRowComponent],
  templateUrl: './exercicio-card.component.html',
  styleUrl: './exercicio-card.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExercicioCardComponent {
  readonly exercicio = input.required<ExercicioDoDia>();
  readonly sync = input<Readonly<Record<string, StatusSync>>>({});

  readonly serieAlterada = output<SerieAlterada>();
  readonly serieAdicionada = output<string>();
  readonly serieRemovida = output<{ exercicioId: string; numero: number }>();
  readonly exercicioAlterado = output<ExercicioAlterado>();

  protected readonly p = computed(() => this.exercicio().prescricao);
  protected readonly series = computed(() => seriesParaExibir(this.exercicio()));
  protected readonly sugestao = computed(() => sugestaoDaSerie(this.p()));
  protected readonly dicaReps = computed(() => {
    const p = this.p();
    if (p.repsMin !== null && p.repsMax !== null && p.repsMin !== p.repsMax) {
      return `${p.repsMin}–${p.repsMax}`;
    }
    return rotuloReps(p.repsMin, p.repsMax, p.repsTexto);
  });

  /** "5 × 3 · 150 kg · Cinto"; sem carga e com RPE: "carga pelo RPE". */
  protected readonly resumo = computed(() => {
    const p = this.p();
    const partes: string[] = [];
    const series = p.seriesQtd ?? p.seriesTexto;
    const reps = rotuloReps(p.repsMin, p.repsMax, p.repsTexto);
    if (series !== null && reps) partes.push(`${series} × ${reps}`);
    else if (series !== null) partes.push(`${series} séries`);
    else if (reps) partes.push(reps);
    const carga = rotuloCarga(p.cargaKg, p.cargaTexto);
    if (carga) partes.push(carga);
    else if (p.rpeMin !== null || p.rpeMax !== null) partes.push('carga pelo RPE');
    if (p.equipamento) partes.push(p.equipamento);
    return partes.join(' · ');
  });

  /** Só a última série extra (além da prescrição) e ainda vazia pode ser removida. */
  protected readonly podeRemover = computed(() => {
    const series = this.series();
    const ultima = series[series.length - 1];
    const prescritas = this.p().seriesQtd ?? 1;
    return !!ultima && ultima.numero > prescritas && !serieTemRegistro(ultima);
  });

  protected statusDaSerie(numero: number): StatusSync | undefined {
    return this.sync()[chaveDaSerie(this.p().id, numero)];
  }

  protected onSerie(numero: number, alteracao: AlteracaoSerie): void {
    this.serieAlterada.emit({ exercicioId: this.p().id, numero, alteracao });
  }

  protected onAdicionar(): void {
    this.serieAdicionada.emit(this.p().id);
  }

  protected onRemover(): void {
    const ultima = this.series()[this.series().length - 1];
    this.serieRemovida.emit({ exercicioId: this.p().id, numero: ultima.numero });
  }

  protected onNaoFeito(evento: Event): void {
    const naoFeito = (evento.target as HTMLInputElement).checked;
    this.exercicioAlterado.emit({ exercicioId: this.p().id, alteracao: { naoFeito } });
  }

  protected onIntervalo(evento: Event): void {
    const texto = (evento.target as HTMLInputElement).value;
    this.exercicioAlterado.emit({
      exercicioId: this.p().id,
      alteracao: { intervaloTexto: texto.trim() ? texto : null },
    });
  }
}
