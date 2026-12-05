import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { ROTAS } from '@core/routing/route-paths';
import { DiaLido, SemanaLida } from '@features/planilha/planilha.types';
import { ErrorRetryComponent } from '@shared/ui/feedbacks/error-retry/error-retry.component';
import { SkeletonComponent } from '@shared/ui/feedbacks/skeleton/skeleton.component';
import { PageHeaderComponent } from '@shared/ui/primitives/page-header/page-header.component';
import { StatusChipComponent } from '@shared/ui/primitives/status-chip/status-chip.component';
import { SurfaceComponent } from '@shared/ui/primitives/surface/surface.component';
import { RelatorioSemana } from '../data/importacao.types';
import { ImportacaoState } from './importacao.state';
import {
  resumoSemana,
  rotuloCiclo,
  textoCarga,
  textoRpe,
  textoSeriesFeitas,
  textoSeriesReps,
} from './importar.formatos';

const CICLO_NOVO = 'novo';

/**
 * Importar planilha (roadmap, etapa 4): o treinador envia o .xlsx do aluno, revisa a
 * prévia (o que será criado, alterado, mantido; conflitos e avisos) e só então confirma.
 */
@Component({
  selector: 'la-importar-page',
  imports: [
    MatButtonModule,
    MatCheckboxModule,
    MatIconModule,
    NgTemplateOutlet,
    RouterLink,
    ErrorRetryComponent,
    PageHeaderComponent,
    SkeletonComponent,
    StatusChipComponent,
    SurfaceComponent,
  ],
  providers: [ImportacaoState],
  templateUrl: './importar.page.html',
  styleUrl: './importar.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImportarPage implements OnInit {
  protected readonly state = inject(ImportacaoState);

  /** Da rota (`withComponentInputBinding`). */
  readonly alunoId = input.required<string>();

  protected readonly rotaAlunos = ROTAS.painel.alunos;
  protected readonly CICLO_NOVO = CICLO_NOVO;
  protected readonly textoSeriesReps = textoSeriesReps;
  protected readonly textoCarga = textoCarga;
  protected readonly textoRpe = textoRpe;
  protected readonly textoSeriesFeitas = textoSeriesFeitas;
  protected readonly rotuloCiclo = rotuloCiclo;
  protected readonly resumoSemana = resumoSemana;

  protected readonly cicloSelecionado = computed(
    () => this.state.escolhas()?.cicloId ?? CICLO_NOVO,
  );

  /** Avisos da leitura só das semanas marcadas (e os gerais). */
  protected readonly avisosLeitura = computed(() => {
    const lida = this.state.lida();
    const escolhas = this.state.escolhas();
    if (!lida || !escolhas) return [];
    const abas = new Set(
      lida.semanas.filter((s) => escolhas.semanas[s.numero]?.importar).map((s) => s.aba),
    );
    const semanaDaAba = new Set(lida.semanas.map((s) => s.aba));
    return lida.avisos.filter((a) => abas.has(a.aba) || !semanaDaAba.has(a.aba));
  });

  protected readonly semanasMarcadas = computed(() => {
    const lida = this.state.lida();
    const escolhas = this.state.escolhas();
    return lida && escolhas ? lida.semanas.filter((s) => escolhas.semanas[s.numero]?.importar) : [];
  });

  ngOnInit(): void {
    void this.state.carregar(this.alunoId());
  }

  protected onTentarDeNovo(): void {
    void this.state.carregar(this.alunoId());
  }

  protected onArquivo(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    const arquivo = campo.files?.[0];
    campo.value = ''; // permite escolher o mesmo arquivo de novo
    if (arquivo) void this.state.lerArquivo(arquivo);
  }

  protected onCiclo(valor: string): void {
    this.state.alterarCiclo(valor === CICLO_NOVO ? null : valor);
  }

  protected escolha(numero: number) {
    return this.state.escolhas()?.semanas[numero] ?? { importar: false, publicar: false };
  }

  protected relatorioDa(numero: number): RelatorioSemana | null {
    return this.state.previa()?.semanas.find((s) => s.numero === numero) ?? null;
  }

  protected diasDeTreino(semana: SemanaLida): number {
    return semana.dias.filter((d) => !d.descanso).length;
  }

  protected qtdExercicios(semana: SemanaLida): number {
    return semana.dias.reduce((t, d) => t + d.exercicios.length, 0);
  }

  protected tituloDia(d: DiaLido): string {
    return `Dia ${d.numero} (${d.rotulo})`;
  }
}
