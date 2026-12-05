import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { AuthFacade } from '@core/auth/auth.facade';
import { ErrorAdapter } from '@core/errors/error-adapter';
import { ModalService } from '@core/overlay/modal.service';
import { ToastService } from '@core/overlay/toast.service';
import { ROTAS } from '@core/routing/route-paths';
import { StateBase } from '@core/state/state-base';
import { ErrorRetryComponent } from '@shared/ui/feedbacks/error-retry/error-retry.component';
import { SkeletonComponent } from '@shared/ui/feedbacks/skeleton/skeleton.component';
import { PageHeaderComponent } from '@shared/ui/primitives/page-header/page-header.component';
import { StatusChipComponent } from '@shared/ui/primitives/status-chip/status-chip.component';
import { firstValueFrom } from 'rxjs';
import { Treinador } from '../data/painel.types';
import { TreinadoresRepository } from '../data/treinadores.repository';
import {
  TreinadorFormDialogComponent,
  TreinadorFormDialogData,
} from './treinador-form-dialog.component';

/**
 * Treinadores (só o treinador mestre): quem entra no painel, quem é mestre e quantos alunos
 * cada um tem. Remover só depois de passar os alunos para outro treinador (regra do banco).
 */
@Component({
  selector: 'la-treinadores-page',
  imports: [
    MatButtonModule,
    MatIconModule,
    RouterLink,
    ErrorRetryComponent,
    PageHeaderComponent,
    SkeletonComponent,
    StatusChipComponent,
  ],
  templateUrl: './treinadores.page.html',
  styleUrls: ['../shared/painel.css', './treinadores.page.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreinadoresPage implements OnInit {
  private readonly repo = inject(TreinadoresRepository);
  private readonly modal = inject(ModalService);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthFacade);
  protected readonly estado = new StateBase<Treinador[]>();
  protected readonly rotas = ROTAS.painel;

  ngOnInit(): void {
    void this.carregar();
  }

  protected carregar(): Promise<void> {
    return this.estado.run(() => this.repo.listar());
  }

  protected ehVoce(t: Treinador): boolean {
    return !!t.perfilId && t.perfilId === this.auth.perfil()?.id;
  }

  protected async abrir(treinador?: Treinador): Promise<void> {
    const ref = this.modal.abrir<TreinadorFormDialogComponent, TreinadorFormDialogData, boolean>(
      TreinadorFormDialogComponent,
      'md',
      { data: { treinador } },
    );
    if (!(await firstValueFrom(ref.afterClosed()))) return;
    this.toast.sucesso(treinador ? 'Treinador atualizado.' : 'Treinador adicionado.');
    await this.carregar();
  }

  protected async remover(t: Treinador): Promise<void> {
    const confirmado = await this.modal.confirmar({
      titulo: `Remover ${t.nome}?`,
      pergunta:
        'A pessoa deixa de entrar no painel. Se também for aluno, continua com a área dela.',
      textoConfirmar: 'Remover',
      tipo: 'perigo',
    });
    if (!confirmado) return;
    try {
      await this.repo.remover(t.email);
      this.estado.patch((lista) => lista.filter((x) => x.email !== t.email));
      this.toast.sucesso('Treinador removido.');
    } catch (e) {
      const erro = ErrorAdapter.adapt(e);
      await this.modal.abrirErro(erro.userMessage, erro.title);
    }
  }
}
