/**
 * Produção (npm run build → Cloudflare). Só valores PÚBLICOS (CLAUDE.md, regra 10).
 *
 * PENDENTE: o projeto Supabase de produção (do Miguel) ainda não existe. Quando existir,
 * preencha supabaseUrl e supabasePublishableKey com os dados de
 * Project Settings > API Keys desse projeto (docs/deploy-cloudflare.md, passo 4).
 * Enquanto estiverem vazios, o site público funciona e o "Entrar" mostra erro.
 */
export const environment = {
  production: true,
  demo: false,
  siteUrl: 'https://ludusactius.com.br',
  supabaseUrl: '', // ex.: 'https://<ref-do-projeto-do-miguel>.supabase.co'
  supabasePublishableKey: '', // ex.: 'sb_publishable_...'
};
