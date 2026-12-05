import { Injectable, computed, inject, signal } from '@angular/core';
import { AuthFacade } from '@core/auth/auth.facade';
import { AppError } from '@core/errors/app-error';
import { ErrorAdapter } from '@core/errors/error-adapter';
import { StateBase } from '@core/state/state-base';
import { carregarModeloV2, gerarBlobXlsx } from '@features/planilha/escrever-xlsx';
import { exportarPlanilhaV2, nomeArquivoExportacao } from '@features/planilha/v2/exportador-v2';
import { AcompanhamentoRepository } from '../data/acompanhamento.repository';
import { AlunosRepository } from '../data/alunos.repository';
import { montarPlanilhaExportacao } from '../data/exportacao.mapper';
import { AlunoPainel, CicloComSemanas } from '../data/painel.types';

export interface ArquivoGerado {
  readonly nome: string;
  readonly blob: Blob;
  readonly semanas: number;
  readonly avisos: readonly string[];
}

/**
 * Exportar (04-fluxos §4): aluno → ciclo → semanas → .xlsx no layout v2, gerado no
 * navegador (ExcelJS sob demanda). Nada passa por servidor além da leitura dos dados.
 */
@Injectable()
export class ExportacaoState {
  private readonly alunosRepo = inject(AlunosRepository);
  private readonly repo = inject(AcompanhamentoRepository);
  private readonly auth = inject(AuthFacade);

  private readonly alunosEstado = new StateBase<AlunoPainel[]>();
  private readonly ciclosEstado = new StateBase<CicloComSemanas[]>();

  readonly alunos = this.alunosEstado.data;
  readonly erroAlunos = this.alunosEstado.error;
  readonly ciclos = this.ciclosEstado.data;
  readonly carregandoCiclos = this.ciclosEstado.isLoading;
  readonly erroCiclos = this.ciclosEstado.error;

  readonly alunoId = signal<string | null>(null);
  readonly cicloId = signal<string | null>(null);
  readonly marcadas = signal<ReadonlySet<string>>(new Set());

  readonly gerando = signal(false);
  readonly erroGerar = signal<AppError | null>(null);
  readonly gerado = signal<ArquivoGerado | null>(null);

  readonly aluno = computed(() => this.alunos()?.find((a) => a.id === this.alunoId()) ?? null);
  /** Ciclos com semanas (só esses dá para exportar). */
  readonly ciclosComSemanas = computed(() => (this.ciclos() ?? []).filter((c) => c.semanas.length));
  readonly ciclo = computed(
    () => this.ciclosComSemanas().find((c) => (c.id ?? '') === (this.cicloId() ?? '')) ?? null,
  );
  /** Semanas do ciclo em ordem crescente. */
  readonly semanas = computed(() =>
    [...(this.ciclo()?.semanas ?? [])].sort((a, b) => a.numero - b.numero),
  );
  readonly qtdMarcadas = computed(
    () => this.semanas().filter((s) => this.marcadas().has(s.id)).length,
  );

  carregarAlunos(): Promise<void> {
    return this.alunosEstado.run(() => this.alunosRepo.listar());
  }

  /** Escolhe o aluno e carrega os ciclos. `ciclo`/`semanas` vêm da URL quando houver. */
  async escolherAluno(
    alunoId: string | null,
    preferencia: { ciclo?: string | null; semanas?: readonly string[] } = {},
  ): Promise<void> {
    this.alunoId.set(alunoId);
    this.gerado.set(null);
    this.erroGerar.set(null);
    this.ciclosEstado.reset();
    this.cicloId.set(null);
    this.marcadas.set(new Set());
    if (!alunoId) return;
    await this.ciclosEstado.run(() => this.repo.listarCiclos(alunoId));
    const ciclos = this.ciclosComSemanas();
    const pedido =
      preferencia.ciclo !== undefined
        ? ciclos.find((c) => (c.id ?? '') === (preferencia.ciclo ?? ''))
        : undefined;
    this.escolherCiclo((pedido ?? ciclos[0])?.id ?? null, preferencia.semanas);
  }

  escolherCiclo(cicloId: string | null, semanas?: readonly string[]): void {
    this.cicloId.set(cicloId);
    this.gerado.set(null);
    const ids = this.semanas().map((s) => s.id);
    const pedidas = semanas?.filter((id) => ids.includes(id)) ?? [];
    this.marcadas.set(new Set(pedidas.length ? pedidas : ids));
  }

  alternarSemana(semanaId: string, marcada: boolean): void {
    this.gerado.set(null);
    this.marcadas.update((atual) => {
      const n = new Set(atual);
      if (marcada) n.add(semanaId);
      else n.delete(semanaId);
      return n;
    });
  }

  marcarTodas(marcar: boolean): void {
    this.gerado.set(null);
    this.marcadas.set(new Set(marcar ? this.semanas().map((s) => s.id) : []));
  }

  async gerar(): Promise<ArquivoGerado | null> {
    const aluno = this.aluno();
    const ids = this.semanas()
      .filter((s) => this.marcadas().has(s.id))
      .map((s) => s.id);
    if (!aluno || ids.length === 0) return null;
    this.gerando.set(true);
    this.erroGerar.set(null);
    try {
      const [semanas, marcas, recomendacoes] = await Promise.all([
        this.repo.buscarSemanas(ids),
        this.repo.listarMarcas(aluno.id),
        this.repo.buscarRecomendacoes(aluno.id),
      ]);
      const livro = exportarPlanilhaV2(
        montarPlanilhaExportacao({
          treinador: this.auth.perfil()?.nome ?? null,
          aluno,
          marcas,
          semanas,
          recomendacoes,
        }),
      );
      const arquivo: ArquivoGerado = {
        nome: nomeArquivoExportacao(
          aluno.nome,
          semanas.map((s) => s.numero),
        ),
        blob: await gerarBlobXlsx(livro, await carregarModeloV2()),
        semanas: semanas.length,
        avisos: livro.avisos,
      };
      this.gerado.set(arquivo);
      return arquivo;
    } catch (e) {
      this.erroGerar.set(ErrorAdapter.adapt(e));
      return null;
    } finally {
      this.gerando.set(false);
    }
  }
}
