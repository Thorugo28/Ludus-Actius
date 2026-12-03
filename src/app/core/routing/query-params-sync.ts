import { computed, inject, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';

/** Conversor de um parâmetro: string da URL ⇄ valor tipado, com padrão. */
export interface ParamDef<T> {
  readonly padrao: T;
  ler(bruto: string): T | undefined;
  escrever(valor: T): string;
  igual?(a: T, b: T): boolean;
}

export type QueryParamsSchema<T> = { readonly [K in keyof T]: ParamDef<T[K]> };

/** Conversores prontos. Lixo na URL cai no padrão (nunca NaN). */
export const param = {
  texto(padrao = ''): ParamDef<string> {
    return { padrao, ler: (v) => v.trim(), escrever: (v) => v };
  },
  numero(padrao: number): ParamDef<number> {
    return {
      padrao,
      ler: (v) => {
        const n = Number(v.replace(',', '.'));
        return v.trim() !== '' && Number.isFinite(n) ? n : undefined;
      },
      escrever: (v) => String(v),
    };
  },
  booleano(padrao = false): ParamDef<boolean> {
    return {
      padrao,
      ler: (v) =>
        v === 'true' || v === '1' ? true : v === 'false' || v === '0' ? false : undefined,
      escrever: (v) => String(v),
    };
  },
  opcao<const O extends string>(opcoes: readonly O[], padrao: O): ParamDef<O> {
    return {
      padrao,
      ler: (v) => ((opcoes as readonly string[]).includes(v) ? (v as O) : undefined),
      escrever: (v) => v,
    };
  },
  /** Data no formato AAAA-MM-DD; `null` quando ausente. */
  data(): ParamDef<string | null> {
    return {
      padrao: null,
      ler: (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : undefined),
      escrever: (v) => v ?? '',
    };
  },
} as const;

/** Lê só as chaves do schema (allow-list), convertendo e caindo no padrão. */
export function lerQueryParams<T>(schema: QueryParamsSchema<T>, params: ParamMap): T {
  const resultado = {} as T;
  for (const chave of Object.keys(schema) as (keyof T & string)[]) {
    const def = schema[chave];
    const bruto = params.get(chave);
    const lido = bruto === null ? undefined : def.ler(bruto);
    resultado[chave] = lido === undefined ? def.padrao : lido;
  }
  return resultado;
}

/** Monta os query params, omitindo os valores iguais ao padrão. `null` remove da URL. */
export function escreverQueryParams<T>(
  schema: QueryParamsSchema<T>,
  valores: Partial<T>,
): Record<string, string | null> {
  const saida: Record<string, string | null> = {};
  for (const chave of Object.keys(valores) as (keyof T & string)[]) {
    const def = schema[chave];
    if (!def) continue;
    const valor = valores[chave] as T[typeof chave];
    const igual = def.igual ?? ((a, b) => a === b);
    const texto = igual(valor, def.padrao) ? '' : def.escrever(valor);
    saida[chave] = texto === '' ? null : texto;
  }
  return saida;
}

export interface QueryParamsSync<T> {
  /** Filtro atual, lido da URL. */
  readonly valores: Signal<T>;
  /** Atualiza a URL (merge), sem empilhar histórico. */
  atualizar(parcial: Partial<T>): Promise<boolean>;
  /** Volta tudo ao padrão. */
  limpar(): Promise<boolean>;
}

/**
 * Sincroniza um filtro com os query params da rota atual (01-arquitetura §4.3).
 * Chame em contexto de injeção (campo de classe de um container).
 */
export function injectQueryParamsSync<T>(schema: QueryParamsSchema<T>): QueryParamsSync<T> {
  const route = inject(ActivatedRoute);
  const router = inject(Router);
  const paramMap = toSignal(route.queryParamMap, { requireSync: true });
  const valores = computed(() => lerQueryParams(schema, paramMap()));

  const navegar = (queryParams: Record<string, string | null>) =>
    router.navigate([], {
      relativeTo: route,
      queryParams,
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });

  return {
    valores,
    atualizar: (parcial) => navegar(escreverQueryParams(schema, parcial)),
    limpar: () => {
      const nulos: Record<string, null> = {};
      for (const chave of Object.keys(schema)) nulos[chave] = null;
      return navegar(nulos);
    },
  };
}
