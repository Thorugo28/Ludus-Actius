import { Injectable, inject, signal } from '@angular/core';
import { AppError } from '@core/errors/app-error';
import { ErrorAdapter } from '@core/errors/error-adapter';
import { StateBase } from '@core/state/state-base';
import { DadosEvolucao, MarcaE1rm, NovaMarcaManual } from './evolucao.types';
import { EvolucaoRepository } from './evolucao.repository';

/**
 * Estado das telas Histórico e Evolução (aluno e painel). Escopo da página:
 * `providers: [EvolucaoState]`. `alunoId` nulo = aluno logado.
 */
@Injectable()
export class EvolucaoState {
  private readonly repo = inject(EvolucaoRepository);
  private readonly estado = new StateBase<DadosEvolucao>();
  private alunoId: string | null = null;

  readonly dados = this.estado.data;
  readonly erro = this.estado.error;
  readonly salvando = signal(false);
  readonly erroMarca = signal<AppError | null>(null);

  carregar(alunoId: string | null): Promise<void> {
    this.alunoId = alunoId;
    return this.estado.run(() => this.repo.buscar(alunoId));
  }

  recarregar(): Promise<void> {
    return this.carregar(this.alunoId);
  }

  /** Grava o E1RM informado pelo treinador. Devolve a marca, ou nulo se falhou. */
  async registrarMarca(nova: NovaMarcaManual): Promise<MarcaE1rm | null> {
    if (!this.alunoId) return null;
    this.salvando.set(true);
    this.erroMarca.set(null);
    try {
      const marca = await this.repo.registrarMarca(this.alunoId, nova);
      this.estado.patch((d) => ({ ...d, marcas: [...d.marcas, marca] }));
      return marca;
    } catch (e) {
      this.erroMarca.set(ErrorAdapter.adapt(e));
      return null;
    } finally {
      this.salvando.set(false);
    }
  }

  async removerMarca(marca: MarcaE1rm): Promise<boolean> {
    const antes = this.dados();
    this.estado.patch((d) => ({ ...d, marcas: d.marcas.filter((m) => m.id !== marca.id) }));
    try {
      await this.repo.removerMarca(marca.id);
      return true;
    } catch (e) {
      this.estado.setData(antes);
      this.erroMarca.set(ErrorAdapter.adapt(e));
      return false;
    }
  }
}
