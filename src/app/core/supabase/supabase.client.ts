import { InjectionToken } from '@angular/core';
import { environment } from '@env/environment';
import { SupabaseClient, createClient } from '@supabase/supabase-js';
import { Database } from './database.types';

export type LudusSupabaseClient = SupabaseClient<Database>;

/**
 * Cliente único do Supabase. Só os repositórios (`*.repository.ts`) injetam este token
 * (CLAUDE.md, regra 4). Criado sob demanda: no modo demonstração nunca é instanciado.
 */
export const SUPABASE_CLIENT = new InjectionToken<LudusSupabaseClient>('SUPABASE_CLIENT', {
  providedIn: 'root',
  factory: () => criarSupabaseClient(environment.supabaseUrl, environment.supabasePublishableKey),
});

export function criarSupabaseClient(url: string, chavePublica: string): LudusSupabaseClient {
  if (!url || !chavePublica) {
    throw new Error(
      'Supabase não configurado: preencha supabaseUrl e supabasePublishableKey em ' +
        'src/environments/environment.ts (docs/supabase/passo-a-passo.md) ou rode `npm run start:demo`.',
    );
  }
  return createClient<Database>(url, chavePublica, {
    auth: {
      flowType: 'pkce',
      detectSessionInUrl: true,
      persistSession: true,
      autoRefreshToken: true,
    },
  });
}
