import { Injectable, inject } from '@angular/core';
import { StateBase } from '@core/state/state-base';
import { InformacoesAluno } from '@shared/types/treino';
import { InformacoesRepository } from './informacoes.repository';

/** Recomendações e marcas de E1RM da tela Informações. */
@Injectable({ providedIn: 'root' })
export class InformacoesState {
  private readonly repo = inject(InformacoesRepository);
  private readonly estado = new StateBase<InformacoesAluno>();

  readonly informacoes = this.estado.data;
  readonly isLoading = this.estado.isLoading;
  readonly error = this.estado.error;

  carregar(): Promise<void> {
    return this.estado.run(() => this.repo.buscar());
  }
}
