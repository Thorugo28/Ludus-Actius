import { Provider } from '@angular/core';
import { SUPABASE_CLIENT } from '@core/supabase/supabase.client';

/** Resposta configurável de uma consulta (o que o supabase-js devolve no `await`). */
export interface RespostaFake {
  data?: unknown;
  error?: unknown;
}

/** Chamada registrada: tabela/rpc + cada método encadeado com seus argumentos. */
export interface ChamadaFake {
  alvo: string;
  metodos: [string, unknown[]][];
}

const METODOS = [
  'select',
  'insert',
  'update',
  'upsert',
  'delete',
  'eq',
  'neq',
  'not',
  'in',
  'or',
  'is',
  'order',
  'limit',
  'single',
  'maybeSingle',
];

/**
 * SupabaseClient falso para testar repositórios: `from()`/`rpc()` devolvem um
 * query builder encadeável que resolve com a resposta configurada para o alvo.
 */
export class SupabaseFake {
  readonly chamadas: ChamadaFake[] = [];
  private readonly respostas = new Map<string, RespostaFake[]>();
  readonly auth = {
    getSession: vi.fn(async () => ({ data: { session: null }, error: null })),
    signInWithOAuth: vi.fn(async () => ({ data: {}, error: null })),
    signOut: vi.fn(async () => ({ error: null })),
    onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
  };

  /** Próxima(s) resposta(s) para a tabela ou função (fila; a última se repete). */
  responder(alvo: string, ...respostas: RespostaFake[]): this {
    this.respostas.set(alvo, respostas);
    return this;
  }

  from(tabela: string): unknown {
    return this.builder(tabela, []);
  }

  rpc(funcao: string, args?: unknown): unknown {
    return this.builder(`rpc:${funcao}`, [['rpc', [args]]]);
  }

  /** Métodos chamados na última consulta ao alvo. */
  ultima(alvo: string): ChamadaFake | undefined {
    return [...this.chamadas].reverse().find((c) => c.alvo === alvo);
  }

  private builder(alvo: string, iniciais: [string, unknown[]][]): unknown {
    const chamada: ChamadaFake = { alvo, metodos: [...iniciais] };
    this.chamadas.push(chamada);
    const resolver = () => {
      const fila = this.respostas.get(alvo) ?? [];
      const r = fila.length > 1 ? fila.shift()! : (fila[0] ?? {});
      return { data: r.data ?? null, error: r.error ?? null };
    };
    const b: Record<string, unknown> = {
      then: (ok: (v: unknown) => unknown, erro?: (e: unknown) => unknown) =>
        Promise.resolve(resolver()).then(ok, erro),
    };
    for (const m of METODOS) {
      b[m] = (...args: unknown[]) => {
        chamada.metodos.push([m, args]);
        return b;
      };
    }
    return b;
  }
}

export function provideSupabaseFake(): { fake: SupabaseFake; provider: Provider } {
  const fake = new SupabaseFake();
  return { fake, provider: { provide: SUPABASE_CLIENT, useValue: fake } };
}
