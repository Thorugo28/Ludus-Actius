import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { AppError } from '@core/errors/app-error';
import { ModalService } from '@core/overlay/modal.service';
import { ToastService } from '@core/overlay/toast.service';
import { ROTAS } from '@core/routing/route-paths';
import { ExercicioPrescrito } from '@shared/types/treino';
import { ErrorRetryComponent } from '@shared/ui/feedbacks/error-retry/error-retry.component';
import { SkeletonComponent } from '@shared/ui/feedbacks/skeleton/skeleton.component';
import { PageHeaderComponent } from '@shared/ui/primitives/page-header/page-header.component';
import { StatusChipComponent } from '@shared/ui/primitives/status-chip/status-chip.component';
import { dataCurta } from '@shared/utils/datas';
import { firstValueFrom } from 'rxjs';
import { AjustePrescricao } from '../data/painel.types';
import {
  AjustePrescricaoDialogComponent,
  AjusteDialogData,
} from './components/ajuste-prescricao-dialog.component';
import { DiaPainelComponent } from './components/dia-painel.component';
import { SemanaState } from './semana.state';

/**
 * Semana do aluno (especificação, Treinador): prescrição e registro lado a lado, feedback
 * de cada dia, comentário do treinador por dia, ajustes pequenos e publicar/despublicar.
 */
@Component({
  selector: 'la-semana-page',
  imports: [
    MatButtonModule,
    MatIconModule,
    RouterLink,
    DiaPainelComponent,
    ErrorRetryComponent,
    PageHeaderComponent,
    SkeletonComponent,
    StatusChipComponent,
  ],
  providers: [SemanaState],
  templateUrl: './semana.page.html',
  styleUrls: ['../shared/painel.css', './semana.page.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SemanaPage implements OnInit {
  protected readonly state = inject(SemanaState);
  private readonly modal = inject(ModalService);
  private readonly toast = inject(ToastService);

  readonly alunoId = input.required<string>();
  readonly semanaId = input.required<string>();

  protected readonly rotas = ROTAS.painel;
  protected readonly dataCurta = dataCurta;

  protected readonly subtitulo = computed(() => {
    const s = this.state.semana();
    if (!s) return '';
    return [s.alunoNome, s.ciclo?.nome, s.periodo].filter(Boolean).join(' · ');
  });

  ngOnInit(): void {
    void this.state.carregar(this.semanaId(), this.alunoId());
  }

  protected recarregar(): void {
    void this.state.carregar(this.semanaId(), this.alunoId());
  }

  protected irParaDia(numero: number): void {
    document
      .getElementById(`dia-${numero}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  protected async onComentario(diaId: string, texto: string): Promise<void> {
    try {
      await this.state.salvarComentario(diaId, texto);
      this.toast.sucesso('Comentário salvo.');
    } catch (e) {
      this.toast.erro((e as AppError).userMessage);
    }
  }

  protected async onAjustar(exercicio: ExercicioPrescrito): Promise<void> {
    const ref = this.modal.abrir<
      AjustePrescricaoDialogComponent,
      AjusteDialogData,
      AjustePrescricao
    >(AjustePrescricaoDialogComponent, 'md', { data: { exercicio } });
    const ajuste = await firstValueFrom(ref.afterClosed());
    if (!ajuste) return;
    try {
      await this.state.ajustar(exercicio.id, ajuste);
      this.toast.sucesso('Prescrição ajustada.');
    } catch (e) {
      await this.modal.abrirErro((e as AppError).userMessage);
    }
  }

  protected async onAdicionar(diaId: string): Promise<void> {
    const ref = this.modal.abrir<
      AjustePrescricaoDialogComponent,
      AjusteDialogData,
      AjustePrescricao
    >(AjustePrescricaoDialogComponent, 'md', { data: {} });
    const dados = await firstValueFrom(ref.afterClosed());
    if (!dados) return;
    try {
      await this.state.adicionarExercicio(diaId, dados);
      this.toast.sucesso('Exercício adicionado.');
    } catch (e) {
      await this.modal.abrirErro((e as AppError).userMessage);
    }
  }

  protected async onRemover(diaId: string, exercicio: ExercicioPrescrito): Promise<void> {
    const ok = await this.modal.confirmar({
      titulo: `Remover ${exercicio.nome}?`,
      pergunta: 'O exercício sai deste dia. O aluno ainda não registrou nada nele.',
      textoConfirmar: 'Remover',
      tipo: 'perigo',
    });
    if (!ok) return;
    try {
      await this.state.removerExercicio(diaId, exercicio.id);
      this.toast.sucesso('Exercício removido.');
    } catch (e) {
      await this.modal.abrirErro((e as AppError).userMessage);
    }
  }

  protected async alternarPublicacao(): Promise<void> {
    const s = this.state.semana();
    if (!s) return;
    const publicar = !s.publicadaEm;
    const ok = await this.modal.confirmar(
      publicar
        ? {
            titulo: `Publicar a semana ${s.numero}?`,
            pergunta: `${s.alunoNome} passa a ver esta semana no portal.`,
            textoConfirmar: 'Publicar',
          }
        : {
            titulo: `Voltar a semana ${s.numero} para rascunho?`,
            pergunta: `${s.alunoNome} deixa de ver esta semana. Os registros dele são mantidos.`,
            textoConfirmar: 'Voltar para rascunho',
          },
    );
    if (!ok) return;
    try {
      await this.state.definirPublicacao(publicar);
      this.toast.sucesso(publicar ? 'Semana publicada.' : 'Semana em rascunho.');
    } catch (e) {
      await this.modal.abrirErro((e as AppError).userMessage, (e as AppError).title);
    }
  }
}
