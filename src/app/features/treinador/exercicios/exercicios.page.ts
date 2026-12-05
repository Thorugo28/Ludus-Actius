import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ModalService } from '@core/overlay/modal.service';
import { ToastService } from '@core/overlay/toast.service';
import { injectQueryParamsSync, param } from '@core/routing/query-params-sync';
import { StateBase } from '@core/state/state-base';
import { ErrorAdapter } from '@core/errors/error-adapter';
import { LEVANTAMENTOS, NOMES_LEVANTAMENTO } from '@shared/evolucao/evolucao';
import { Levantamento } from '@shared/types/treino';
import { EmptyStateComponent } from '@shared/ui/feedbacks/empty-state/empty-state.component';
import { ErrorRetryComponent } from '@shared/ui/feedbacks/error-retry/error-retry.component';
import { SkeletonComponent } from '@shared/ui/feedbacks/skeleton/skeleton.component';
import { PageHeaderComponent } from '@shared/ui/primitives/page-header/page-header.component';
import { SurfaceComponent } from '@shared/ui/primitives/surface/surface.component';
import { firstValueFrom } from 'rxjs';
import { CatalogoRepository } from '../data/catalogo.repository';
import { ItemCatalogo, NomeUsado, filtrarCatalogo } from '../data/catalogo.types';
import {
  JuntarExerciciosData,
  JuntarExerciciosDialogComponent,
} from './juntar-exercicios-dialog.component';

/**
 * Catálogo de exercícios (etapa 6). Cada nome da planilha conta separado no
 * histórico; aqui o treinador junta os que são o mesmo exercício, separa de novo
 * e escolhe qual exercício representa agachamento, supino e terra na Evolução.
 */
@Component({
  selector: 'la-exercicios-page',
  imports: [
    MatButtonModule,
    MatIconModule,
    EmptyStateComponent,
    ErrorRetryComponent,
    PageHeaderComponent,
    SkeletonComponent,
    SurfaceComponent,
  ],
  templateUrl: './exercicios.page.html',
  styleUrls: ['../shared/painel.css', './exercicios.page.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExerciciosPage implements OnInit {
  private readonly repo = inject(CatalogoRepository);
  private readonly modal = inject(ModalService);
  private readonly toast = inject(ToastService);
  protected readonly estado = new StateBase<ItemCatalogo[]>();
  protected readonly filtro = injectQueryParamsSync({ busca: param.texto() });

  protected readonly levantamentos = LEVANTAMENTOS;
  protected readonly nomesLev = NOMES_LEVANTAMENTO;

  protected readonly visiveis = computed(() =>
    filtrarCatalogo(this.estado.data() ?? [], this.filtro.valores().busca),
  );

  ngOnInit(): void {
    void this.carregar();
  }

  protected carregar(): Promise<void> {
    return this.estado.run(() => this.repo.listar());
  }

  protected onBusca(texto: string): void {
    void this.filtro.atualizar({ busca: texto });
  }

  protected async juntar(item: ItemCatalogo): Promise<void> {
    const ref = this.modal.abrir<JuntarExerciciosDialogComponent, JuntarExerciciosData, boolean>(
      JuntarExerciciosDialogComponent,
      'md',
      { data: { origem: item, itens: this.estado.data() ?? [] } },
    );
    if (!(await firstValueFrom(ref.afterClosed()))) return;
    this.toast.sucesso('Exercícios juntados. O histórico já conta os dois como um só.');
    await this.carregar();
  }

  protected async separar(item: ItemCatalogo, nome: NomeUsado): Promise<void> {
    const id = item.id;
    if (!id) return;
    const ok = await this.modal.confirmar({
      titulo: `Separar “${nome.nome}”?`,
      pergunta: `“${nome.nome}” volta a contar sozinho no histórico, separado de “${item.nome}”.`,
      textoConfirmar: 'Separar',
      tipo: 'padrao',
    });
    if (!ok) return;
    await this.executar(() => this.repo.separar(id, nome.nomeNormalizado), 'Nome separado.');
  }

  protected async definirBase(item: ItemCatalogo, valor: string): Promise<void> {
    const base = (valor || null) as Levantamento | null;
    if (base === item.levantamentoBase) return;
    await this.executar(
      () => this.repo.definirLevantamentoBase(item, base),
      base
        ? `“${item.nome}” agora representa o ${this.nomesLev[base].toLowerCase()} na Evolução.`
        : 'Levantamento base removido.',
    );
  }

  private async executar(acao: () => Promise<void>, sucesso: string): Promise<void> {
    try {
      await acao();
      this.toast.sucesso(sucesso);
    } catch (e) {
      this.toast.erro(ErrorAdapter.adapt(e).userMessage);
    }
    await this.carregar();
  }
}
