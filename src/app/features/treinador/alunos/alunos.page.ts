import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { AuthFacade } from '@core/auth/auth.facade';
import { ModalService } from '@core/overlay/modal.service';
import { ToastService } from '@core/overlay/toast.service';
import { injectQueryParamsSync, param } from '@core/routing/query-params-sync';
import { ROTAS } from '@core/routing/route-paths';
import { StateBase } from '@core/state/state-base';
import { EmptyStateComponent } from '@shared/ui/feedbacks/empty-state/empty-state.component';
import { ErrorRetryComponent } from '@shared/ui/feedbacks/error-retry/error-retry.component';
import { SkeletonComponent } from '@shared/ui/feedbacks/skeleton/skeleton.component';
import { PageHeaderComponent } from '@shared/ui/primitives/page-header/page-header.component';
import { StatusChipComponent } from '@shared/ui/primitives/status-chip/status-chip.component';
import { dataRelativa } from '@shared/utils/datas';
import { firstValueFrom } from 'rxjs';
import { AlunosRepository } from '../data/alunos.repository';
import { AlunoPainel, situacaoDo } from '../data/painel.types';
import { AlunoFormDialogComponent } from '../shared/aluno-form-dialog.component';
import {
  filtrarAlunos,
  RESPONSAVEL_FILTRO,
  ResponsavelFiltro,
  STATUS_FILTRO,
  StatusFiltro,
} from './alunos.filtro';
import { SituacaoChipComponent } from '../shared/situacao-chip.component';

/**
 * Lista de alunos (04-fluxos §5): busca e situação na URL, último treino,
 * semanas sem feedback e alerta de incômodo. "Novo aluno" abre o convite. Todo treinador vê
 * todos os alunos; "Importar" só aparece onde ele pode alterar (responsável ou mestre).
 */
@Component({
  selector: 'la-alunos-page',
  imports: [
    MatButtonModule,
    MatIconModule,
    RouterLink,
    EmptyStateComponent,
    ErrorRetryComponent,
    PageHeaderComponent,
    SituacaoChipComponent,
    SkeletonComponent,
    StatusChipComponent,
  ],
  templateUrl: './alunos.page.html',
  styleUrls: ['../shared/painel.css', './alunos.page.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlunosPage implements OnInit {
  private readonly repo = inject(AlunosRepository);
  private readonly modal = inject(ModalService);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthFacade);
  protected readonly estado = new StateBase<AlunoPainel[]>();
  protected readonly filtro = injectQueryParamsSync({
    busca: param.texto(),
    status: param.opcao(STATUS_FILTRO, 'ativos'),
    responsavel: param.opcao(RESPONSAVEL_FILTRO, 'todos'),
  });

  protected readonly rotas = ROTAS.painel;
  protected readonly dataRelativa = dataRelativa;
  protected readonly situacaoDo = situacaoDo;
  protected readonly opcoesStatus: readonly { valor: StatusFiltro; rotulo: string }[] = [
    { valor: 'ativos', rotulo: 'Ativos' },
    { valor: 'pendentes', rotulo: 'Convite pendente' },
    { valor: 'desativados', rotulo: 'Desativados' },
    { valor: 'todos', rotulo: 'Todos' },
  ];

  protected readonly opcoesResponsavel: readonly { valor: ResponsavelFiltro; rotulo: string }[] = [
    { valor: 'todos', rotulo: 'Todos os treinadores' },
    { valor: 'meus', rotulo: 'Só os meus' },
  ];

  protected readonly visiveis = computed(() =>
    filtrarAlunos(this.estado.data() ?? [], this.filtro.valores(), this.auth.perfil()?.id ?? null),
  );
  /** "8 alunos ativos · 2 com alerta" */
  protected readonly subtitulo = computed(() => {
    const lista = this.estado.data();
    if (!lista) return '';
    const ativos = lista.filter((a) => a.ativo);
    const alerta = ativos.filter((a) => a.ultimoIncomodo || a.semanasSemFeedback > 0).length;
    const base = `${ativos.length} ${ativos.length === 1 ? 'aluno ativo' : 'alunos ativos'}`;
    return alerta ? `${base} · ${alerta} com alerta` : base;
  });

  ngOnInit(): void {
    void this.carregar();
  }

  protected carregar(): Promise<void> {
    return this.estado.run(() => this.repo.listar());
  }

  protected onBusca(texto: string): void {
    void this.filtro.atualizar({ busca: texto });
  }

  protected onStatus(valor: string): void {
    void this.filtro.atualizar({ status: valor as StatusFiltro });
  }

  protected onResponsavel(valor: string): void {
    void this.filtro.atualizar({ responsavel: valor as ResponsavelFiltro });
  }

  protected async novoAluno(): Promise<void> {
    const ref = this.modal.abrir<AlunoFormDialogComponent, object, AlunoPainel>(
      AlunoFormDialogComponent,
      'md',
      { data: {} },
    );
    const novo = await firstValueFrom(ref.afterClosed());
    if (!novo) return;
    this.estado.patch((lista) => [...lista, novo]);
    this.toast.sucesso(`${novo.nome} cadastrado. O acesso libera no primeiro login com o Google.`);
    if (this.filtro.valores().status === 'desativados')
      void this.filtro.atualizar({ status: 'ativos' });
  }
}
