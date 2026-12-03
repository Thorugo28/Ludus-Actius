import { Injectable, computed, inject } from '@angular/core';
import { StateBase } from '@core/state/state-base';
import { DiaResumo, SemanaAtual } from '@shared/types/treino';
import { TreinoRepository } from './treino.repository';

/** Semana atual do aluno (Início e a troca rápida de dia no treino do dia). */
@Injectable({ providedIn: 'root' })
export class SemanaState {
  private readonly repo = inject(TreinoRepository);
  private readonly estado = new StateBase<SemanaAtual | null>();

  readonly semana = this.estado.data;
  readonly isLoading = this.estado.isLoading;
  readonly error = this.estado.error;
  /** Já houve uma resposta do servidor (semana pode ser nula = nenhuma publicada). */
  readonly carregada = computed(() => this.estado.lastUpdated() !== null);
  readonly dias = computed(() => this.semana()?.dias ?? []);

  carregar(): Promise<void> {
    return this.estado.run(() => this.repo.buscarSemanaAtual());
  }

  async carregarSeNecessario(): Promise<void> {
    if (!this.carregada() && !this.isLoading()) await this.carregar();
  }

  /** Mantém o resumo do dia em dia depois de um registro (sem recarregar tudo). */
  atualizarDia(resumo: DiaResumo): void {
    this.estado.patch((semana) =>
      semana
        ? { ...semana, dias: semana.dias.map((d) => (d.id === resumo.id ? resumo : d)) }
        : semana,
    );
  }

  reset(): void {
    this.estado.reset();
  }
}
