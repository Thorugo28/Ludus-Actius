import { Injectable, computed, inject, signal } from '@angular/core';
import { AppError } from '@core/errors/app-error';
import { ErrorAdapter } from '@core/errors/error-adapter';
import { StateBase } from '@core/state/state-base';
import { normalizar } from '@features/planilha/celulas';
import { lerXlsx } from '@features/planilha/ler-xlsx';
import { ErroPlanilha, PlanilhaBruta, PlanilhaLida } from '@features/planilha/planilha.types';
import { importarPlanilhaV2 } from '@features/planilha/v2/importador-v2';
import { montarBruto, montarDados, semanasEscolhidas } from '../data/importacao.mapper';
import { ImportacaoRepository } from '../data/importacao.repository';
import {
  AlunoResumo,
  CicloResumo,
  EscolhasImportacao,
  PedidoImportacao,
  RelatorioImportacao,
} from '../data/importacao.types';

export type EtapaImportacao = 'arquivo' | 'lendo' | 'previa' | 'aplicando' | 'concluida';

interface Contexto {
  readonly aluno: AlunoResumo;
  readonly ciclos: readonly CicloResumo[];
}

/** Limite de tamanho do .xlsx (a planilha real tem ~400 kB por causa do logo). */
export const TAMANHO_MAXIMO = 10 * 1024 * 1024;

/**
 * Fluxo da tela Importar planilha (04-fluxos §3): arquivo → leitura no navegador →
 * prévia (a RPC simula) → confirmação → relatório. Escopo da página (providers do componente).
 */
@Injectable()
export class ImportacaoState {
  private readonly repo = inject(ImportacaoRepository);
  private readonly contexto = new StateBase<Contexto>();
  private readonly previaEstado = new StateBase<RelatorioImportacao | null>();
  private bruta: PlanilhaBruta | null = null;

  readonly aluno = computed(() => this.contexto.data()?.aluno ?? null);
  readonly ciclos = computed(() => this.contexto.data()?.ciclos ?? []);
  readonly carregandoAluno = this.contexto.isLoading;
  readonly erroAluno = this.contexto.error;

  readonly etapa = signal<EtapaImportacao>('arquivo');
  readonly arquivoNome = signal<string | null>(null);
  readonly erroLeitura = signal<string | null>(null);
  readonly lida = signal<PlanilhaLida | null>(null);
  readonly escolhas = signal<EscolhasImportacao | null>(null);

  readonly previa = this.previaEstado.data;
  readonly simulando = this.previaEstado.isLoading;
  readonly erroPrevia = this.previaEstado.error;

  readonly confirmarConflitos = signal(false);
  readonly erroAplicar = signal<AppError | null>(null);
  readonly resultado = signal<RelatorioImportacao | null>(null);

  readonly qtdEscolhidas = computed(() => {
    const lida = this.lida();
    const escolhas = this.escolhas();
    return lida && escolhas ? semanasEscolhidas(lida, escolhas).length : 0;
  });

  /** Nome da planilha (E7) diferente do aluno escolhido: aviso, não bloqueio. */
  readonly nomeNaPlanilha = computed(() => {
    const nome = this.lida()?.semanas.find((s) => s.cabecalho.nomeAluno)?.cabecalho.nomeAluno;
    const aluno = this.aluno();
    if (!nome || !aluno) return null;
    return normalizar(nome) === normalizar(aluno.nome) ? null : nome;
  });

  readonly podeAplicar = computed(() => {
    const previa = this.previa();
    return (
      this.etapa() === 'previa' &&
      this.qtdEscolhidas() > 0 &&
      previa !== null &&
      !this.simulando() &&
      this.erroPrevia() === null &&
      (!previa.precisaConfirmar || this.confirmarConflitos())
    );
  });

  carregar(alunoId: string): Promise<void> {
    return this.contexto.run(async () => {
      const [aluno, ciclos] = await Promise.all([
        this.repo.buscarAluno(alunoId),
        this.repo.listarCiclos(alunoId),
      ]);
      return { aluno, ciclos };
    });
  }

  async lerArquivo(arquivo: File): Promise<void> {
    this.erroLeitura.set(null);
    if (!/\.xlsx$/i.test(arquivo.name)) {
      this.erroLeitura.set(
        'O arquivo precisa ser .xlsx. No Google Sheets: Arquivo > Fazer download > Microsoft Excel (.xlsx).',
      );
      return;
    }
    if (arquivo.size > TAMANHO_MAXIMO) {
      this.erroLeitura.set('Arquivo grande demais (mais de 10 MB). Confira se é a planilha certa.');
      return;
    }

    this.etapa.set('lendo');
    try {
      const bruta = await lerXlsx(await arquivo.arrayBuffer(), arquivo.name);
      const lida = importarPlanilhaV2(bruta);
      this.bruta = bruta;
      this.lida.set(lida);
      this.arquivoNome.set(arquivo.name);
      this.escolhas.set({
        cicloId: this.ciclos()[0]?.id ?? null,
        semanas: Object.fromEntries(
          lida.semanas.map((s) => [s.numero, { importar: s.temConteudo, publicar: true }]),
        ),
        atualizarRecomendacoes: false,
      });
      this.resultado.set(null);
      this.erroAplicar.set(null);
      this.etapa.set('previa');
      await this.simular();
    } catch (erro) {
      this.etapa.set('arquivo');
      this.erroLeitura.set(
        erro instanceof ErroPlanilha
          ? `Não deu para ler a planilha (${erro.detalhe})`
          : `Não deu para ler a planilha: ${ErrorAdapter.adapt(erro).userMessage}`,
      );
    }
  }

  alterarCiclo(cicloId: string | null): void {
    this.alterar((e) => ({ ...e, cicloId }));
  }

  alterarSemana(numero: number, campo: 'importar' | 'publicar', valor: boolean): void {
    this.alterar((e) => ({
      ...e,
      semanas: { ...e.semanas, [numero]: { ...e.semanas[numero], [campo]: valor } },
    }));
  }

  alterarRecomendacoes(valor: boolean): void {
    this.alterar((e) => ({ ...e, atualizarRecomendacoes: valor }));
  }

  private alterar(fn: (e: EscolhasImportacao) => EscolhasImportacao): void {
    const atual = this.escolhas();
    if (!atual || this.etapa() !== 'previa') return;
    this.escolhas.set(fn(atual));
    void this.simular();
  }

  /** Refaz a prévia com as escolhas atuais (resultado velho é descartado pelo StateBase). */
  simular(): Promise<void> {
    this.confirmarConflitos.set(false);
    this.erroAplicar.set(null);
    const pedido = this.pedido();
    if (!pedido || this.qtdEscolhidas() === 0) {
      this.previaEstado.reset();
      return Promise.resolve();
    }
    return this.previaEstado.run(() => this.repo.simular(pedido));
  }

  async aplicar(): Promise<void> {
    const pedido = this.pedido();
    if (!pedido || !this.podeAplicar()) return;
    this.etapa.set('aplicando');
    this.erroAplicar.set(null);
    try {
      this.resultado.set(await this.repo.aplicar(pedido, this.confirmarConflitos()));
      this.etapa.set('concluida');
    } catch (erro) {
      this.erroAplicar.set(ErrorAdapter.adapt(erro));
      this.etapa.set('previa');
    }
  }

  /** Volta ao começo (outro arquivo). Recarrega os ciclos: pode ter nascido um novo. */
  recomecar(): void {
    this.etapa.set('arquivo');
    this.lida.set(null);
    this.bruta = null;
    this.arquivoNome.set(null);
    this.escolhas.set(null);
    this.erroLeitura.set(null);
    this.erroAplicar.set(null);
    this.confirmarConflitos.set(false);
    this.previaEstado.reset();
    const aluno = this.aluno();
    if (this.resultado() && aluno) void this.carregar(aluno.id);
    this.resultado.set(null);
  }

  private pedido(): PedidoImportacao | null {
    const aluno = this.aluno();
    const lida = this.lida();
    const escolhas = this.escolhas();
    if (!aluno || !lida || !escolhas) return null;
    return {
      alunoId: aluno.id,
      arquivoNome: this.arquivoNome() ?? lida.arquivo,
      dados: montarDados(lida, escolhas),
      bruto: this.bruta ? montarBruto(this.bruta) : null,
    };
  }
}
