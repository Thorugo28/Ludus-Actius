import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { ModalService } from '@core/overlay/modal.service';
import { ToastService } from '@core/overlay/toast.service';
import { injectQueryParamsSync, param } from '@core/routing/query-params-sync';
import { ROTAS } from '@core/routing/route-paths';
import { LEVANTAMENTOS, NOMES_LEVANTAMENTO } from '@shared/evolucao/evolucao';
import { EvolucaoState } from '@shared/evolucao/evolucao.state';
import { MarcaE1rm } from '@shared/evolucao/evolucao.types';
import { PERIODOS, Periodo, filtrarPorPeriodo } from '@shared/evolucao/historico';
import { EvolucaoViewComponent } from '@shared/evolucao/ui/evolucao-view.component';
import { HistoricoViewComponent } from '@shared/evolucao/ui/historico-view.component';
import { Levantamento } from '@shared/types/treino';
import { ErrorRetryComponent } from '@shared/ui/feedbacks/error-retry/error-retry.component';
import { SkeletonComponent } from '@shared/ui/feedbacks/skeleton/skeleton.component';
import { PageHeaderComponent } from '@shared/ui/primitives/page-header/page-header.component';
import { SurfaceComponent } from '@shared/ui/primitives/surface/surface.component';
import { formatarNumero, lerCarga } from '@shared/utils/cargas';
import { dataCurta } from '@shared/utils/datas';
import { AlunosRepository } from '../data/alunos.repository';

const ABAS = ['evolucao', 'historico'] as const;

function hojeIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Evolução e histórico de um aluno no painel (mesma visão do aluno) e o E1RM
 * "de cabeça": o treinador informa e ele vale mais que o estimado das séries.
 */
@Component({
  selector: 'la-aluno-evolucao-page',
  imports: [
    MatButtonModule,
    MatIconModule,
    RouterLink,
    ErrorRetryComponent,
    EvolucaoViewComponent,
    HistoricoViewComponent,
    PageHeaderComponent,
    SkeletonComponent,
    SurfaceComponent,
  ],
  providers: [EvolucaoState],
  templateUrl: './aluno-evolucao.page.html',
  styleUrls: ['../shared/painel.css', './aluno-evolucao.page.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlunoEvolucaoPage implements OnInit {
  protected readonly state = inject(EvolucaoState);
  private readonly alunos = inject(AlunosRepository);
  private readonly modal = inject(ModalService);
  private readonly toast = inject(ToastService);

  /** Da rota (`withComponentInputBinding`). */
  readonly alunoId = input.required<string>();

  protected readonly filtro = injectQueryParamsSync({
    aba: param.opcao(ABAS, 'evolucao'),
    levantamento: param.opcao(LEVANTAMENTOS, 'agachamento'),
    periodo: param.opcao(PERIODOS, '6m'),
    exercicio: param.texto(),
  });

  protected readonly rotas = ROTAS.painel;
  protected readonly levantamentos = LEVANTAMENTOS;
  protected readonly nomes = NOMES_LEVANTAMENTO;
  protected readonly nomeAluno = signal<string | null>(null);
  /** Aluno de outro treinador: sem informar nem apagar E1RM (o banco recusa de todo jeito). */
  protected readonly podeAlterar = signal(true);
  protected readonly hoje = hojeIso();

  /** Formulário do E1RM informado. */
  protected readonly novoKg = signal('');
  protected readonly novaData = signal(hojeIso());
  protected readonly novaObs = signal('');
  protected readonly erroForm = signal<string | null>(null);

  protected readonly registros = computed(() =>
    filtrarPorPeriodo(this.state.dados()?.registros ?? [], this.filtro.valores().periodo),
  );

  ngOnInit(): void {
    void this.state.carregar(this.alunoId());
    this.alunos
      .buscar(this.alunoId())
      .then((a) => {
        this.nomeAluno.set(a.nome);
        this.podeAlterar.set(a.podeAlterar);
      })
      .catch(() => this.nomeAluno.set(null));
  }

  protected onAba(aba: (typeof ABAS)[number]): void {
    void this.filtro.atualizar({ aba });
  }

  protected onLevantamento(levantamento: Levantamento): void {
    void this.filtro.atualizar({ levantamento });
  }

  protected onPeriodo(periodo: Periodo): void {
    void this.filtro.atualizar({ periodo });
  }

  protected onExercicio(exercicio: string): void {
    void this.filtro.atualizar({ exercicio });
  }

  protected async salvarMarca(evento: Event): Promise<void> {
    evento.preventDefault();
    const { cargaKg } = lerCarga(this.novoKg());
    if (cargaKg === null || cargaKg <= 0 || cargaKg >= 1000) {
      this.erroForm.set('Informe o E1RM em kg (ex.: 182,5).');
      return;
    }
    if (!this.novaData() || this.novaData() > this.hoje) {
      this.erroForm.set('Informe uma data até hoje.');
      return;
    }
    this.erroForm.set(null);
    const lev = this.filtro.valores().levantamento;
    const marca = await this.state.registrarMarca({
      levantamento: lev,
      e1rmKg: cargaKg,
      data: this.novaData(),
      observacao: this.novaObs(),
    });
    if (marca) {
      this.novoKg.set('');
      this.novaObs.set('');
      this.toast.sucesso(
        `E1RM de ${this.nomes[lev].toLowerCase()} salvo: ${formatarNumero(cargaKg)} kg.`,
      );
    }
  }

  protected async remover(marca: MarcaE1rm): Promise<void> {
    const ok = await this.modal.confirmar({
      titulo: 'Apagar esta marca?',
      pergunta: `${formatarNumero(marca.e1rmKg)} kg de ${this.nomes[marca.levantamento].toLowerCase()} em ${dataCurta(marca.data)}. O aluno deixa de ver esta marca.`,
      textoConfirmar: 'Apagar',
      tipo: 'perigo',
    });
    if (!ok) return;
    if (await this.state.removerMarca(marca)) this.toast.sucesso('Marca apagada.');
  }
}
