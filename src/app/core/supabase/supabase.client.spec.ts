import { criarSupabaseClient } from './supabase.client';

describe('criarSupabaseClient', () => {
  it('explica o que falta quando o ambiente não foi configurado', () => {
    expect(() => criarSupabaseClient('', '')).toThrow(/environment\.ts/);
  });

  it('cria o cliente com URL e chave pública', () => {
    const client = criarSupabaseClient('http://127.0.0.1:54321', 'sb_publishable_teste');
    expect(client.auth).toBeDefined();
  });
});
