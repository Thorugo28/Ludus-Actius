import { ChangeDetectionStrategy, Component, OnInit, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { ModalService } from '@core/overlay/modal.service';
import { ToastService } from '@core/overlay/toast.service';
import { ROTAS } from '@core/routing/route-paths';
import { environment } from '@env/environment';
import { Levantamento } from '@shared/types/treino';
import { ErrorRetryComponent } from '@shared/ui/feedbacks/error-retry/error-retry.component';
import { SkeletonComponent } from '@shared/ui/feedbacks/skeleton/skeleton.component';
import { PageHeaderComponent } from '@shared/ui/primitives/page-header/page-header.component';
import { StatusChipComponent } from '@shared/ui/primitives/status-chip/status-chip.component';
import { SurfaceComponent } from '@shared/ui/primitives/surface/surface.component';
import { formatarNumero } from '@shared/utils/cargas';
import { dataCurta, dataRelativa } from '@shared/utils/datas';
import { e1rmDeMarca } from '@shared/utils/e1rm';
import { firstValueFrom } from 'rxjs';
import { AlunoPainel, CicloComSemanas, MarcaAtual, situacaoDo } from '../data/painel.types';
import {
  AlunoFormDialogComponent,
  AlunoFormDialogData,
} from '../shared/aluno-form-dialog.component';
import { SituacaoChipComponent } from '../shared/situacao-chip.component';
import { AlunoDetalheState } from './aluno-detalhe.state';

const LEVANTAMENTOS: readonly { chave: Levantamento; nome: string }[] = [
  { chave: 'agachamento', nome: 'Agachamento' },
  { chave: 'supino', nome: 'Supino' },
  { chave: 'terra', nome: 'Terra' },
];

/**
 * Tela Aluno (especificação, Treinador): dados, situação (convite, desativar/reativar),
 * E1RM atual, ciclos e semanas, últimos feedbacks. Abre a semana, importa e exporta.
 */
@Component({
  selector: 'la-aluno-detalhe-page',
  imports: [
    MatButtonModule,
    MatIconModule,
    RouterLink,
    ErrorRetryComponent,
    PageHeaderComponent,
    SituacaoChipComponent,
    SkeletonComponent,
    StatusChipComponent,
    SurfaceComponent,
  ],
  providers: [AlunoDetalheState],
  templateUrl: './aluno-detalhe.page.html',
  styleUrls: ['../shared/painel.css', './aluno-detalhe.page.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlunoDetalhePage implements OnInit {
  protected readonly state = inject(AlunoDetalheState);
  private readonly modal = inject(ModalService);
  private readonly toast = inject(ToastService);

  /** Da rota (`withComponentInputBinding`). */
  readonly alunoId = input.required<string>();

  protected readonly rotas = ROTAS.painel;
  protected readonly levantamentos = LEVANTAMENTOS;
  protected readonly linkConvite = `${environment.siteUrl}${ROTAS.entrar}`;
  protected readonly situacaoDo = situacaoDo;
  protected readonly dataCurta = dataCurta;
  protected readonly dataRelativa = dataRelativa;
  protected readonly kg = formatarNumero;

  ngOnInit(): void {
    void this.state.carregar(this.alunoId());
  }

  protected recarregar(): void {
    void this.state.carregar(this.alunoId());
  }

  protected marca(lev: Levantamento) {
    return this.state.dados()?.marcas.find((m) => m.levantamento === lev) ?? null;
  }

  /** E1RM da marca (cabeçalho "170×4" vira estimado como máxima). */
  protected e1rm(m: MarcaAtual): number {
    return e1rmDeMarca(m.cargaKg, m.reps, m.e1rmKg);
  }

  protected tituloCiclo(c: CicloComSemanas): string {
    if (c.id === null) return 'Semanas sem ciclo';
    if (c.nome) return c.nome;
    const data = c.dataInicio ?? c.criadoEm;
    return data ? `Ciclo de ${dataCurta(data)}` : 'Ciclo';
  }

  protected linkExportar(alunoId: string, cicloId: string | null) {
    return cicloId ? { aluno: alunoId, ciclo: cicloId } : { aluno: alunoId };
  }

  protected async editar(aluno: AlunoPainel): Promise<void> {
    const ref = this.modal.abrir<AlunoFormDialogComponent, AlunoFormDialogData, AlunoPainel>(
      AlunoFormDialogComponent,
      'md',
      { data: { aluno } },
    );
    const salvo = await firstValueFrom(ref.afterClosed());
    if (!salvo) return;
    this.state.substituirAluno(salvo);
    this.toast.sucesso('Dados salvos.');
  }

  protected async alternarSituacao(aluno: AlunoPainel): Promise<void> {
    const desativar = aluno.ativo;
    const confirmado = await this.modal.confirmar(
      desativar
        ? {
            titulo: `Desativar ${aluno.nome}?`,
            pergunta:
              'O aluno continua entrando e vendo o histórico, mas não recebe semanas novas nem registra treinos. Dá para reativar depois.',
            textoConfirmar: 'Desativar',
            tipo: 'padrao',
          }
        : {
            titulo: `Reativar ${aluno.nome}?`,
            pergunta: 'O aluno volta a registrar treinos e a receber semanas novas.',
            textoConfirmar: 'Reativar',
            tipo: 'padrao',
          },
    );
    if (!confirmado) return;
    if (await this.state.definirAtivo(!desativar)) {
      this.toast.sucesso(desativar ? 'Aluno desativado.' : 'Aluno reativado.');
    }
  }

  protected async copiarConvite(aluno: AlunoPainel): Promise<void> {
    const texto = `Oi, ${aluno.nome.split(' ')[0]}! Seu acesso ao portal da Ludus Actius está liberado. Entre em ${this.linkConvite} com a conta Google ${aluno.email}.`;
    try {
      await navigator.clipboard.writeText(texto);
      this.toast.sucesso('Mensagem de convite copiada.');
    } catch {
      this.toast.info(texto);
    }
  }
}
