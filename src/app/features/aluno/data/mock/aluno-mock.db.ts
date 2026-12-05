import { Injectable } from '@angular/core';
import { DiaDeTreino, InformacoesAluno, SemanaAtual } from '@shared/types/treino';
import { DIAS_SEED, INFORMACOES_SEED, SEMANA_SEED } from './semana.seed';

/** Chave do localStorage onde o modo demonstração guarda o que o aluno registrou. */
export const CHAVE_MOCK_DB = 'la.aluno.mock-db';

/** Atraso simulado de rede, para os estados de carregando aparecerem. */
export const LATENCIA_MOCK_MS = 300;

interface Banco {
  semana: Omit<SemanaAtual, 'dias'>;
  dias: DiaDeTreino[];
  informacoes: InformacoesAluno;
}

function semente(): Banco {
  return structuredClone({
    semana: SEMANA_SEED,
    dias: [...DIAS_SEED],
    informacoes: INFORMACOES_SEED,
  });
}

/**
 * "Banco" em memória do modo demonstração, persistido no navegador para o registro
 * sobreviver a recarregar a página. Simula latência e falta de conexão
 * (`navigator.onLine === false` → erro de fetch, que o ErrorAdapter vira SEM_CONEXAO).
 * Só os repositórios de mock (repositorios-mock.ts) usam esta classe.
 */
@Injectable({ providedIn: 'root' })
export class AlunoMockDb {
  latenciaMs = LATENCIA_MOCK_MS;
  private banco: Banco = carregar();

  async ler<T>(fn: (banco: Readonly<Banco>) => T): Promise<T> {
    await this.rede();
    return structuredClone(fn(this.banco));
  }

  async escrever<T>(fn: (banco: Banco) => T): Promise<T> {
    await this.rede();
    const resultado = fn(this.banco);
    salvar(this.banco);
    return structuredClone(resultado);
  }

  /** Volta aos dados de exemplo. */
  reiniciar(): void {
    this.banco = semente();
    salvar(this.banco);
  }

  private async rede(): Promise<void> {
    if (this.latenciaMs > 0) await new Promise((r) => setTimeout(r, this.latenciaMs));
    if (globalThis.navigator?.onLine === false) throw new TypeError('Failed to fetch');
  }
}

function carregar(): Banco {
  try {
    const salvo = globalThis.localStorage?.getItem(CHAVE_MOCK_DB);
    if (salvo) {
      const banco = JSON.parse(salvo) as Banco;
      if (banco.semana?.id === SEMANA_SEED.id && Array.isArray(banco.dias)) return banco;
    }
  } catch {
    // storage indisponível ou corrompido: volta à semente
  }
  return semente();
}

function salvar(banco: Banco): void {
  try {
    globalThis.localStorage?.setItem(CHAVE_MOCK_DB, JSON.stringify(banco));
  } catch {
    // navegação privada sem storage: segue só em memória
  }
}
