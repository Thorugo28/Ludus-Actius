/**
 * Produção (npm run build → Cloudflare). Só valores PÚBLICOS (CLAUDE.md, regra 10).
 *
 * Usa o mesmo projeto Supabase do ambiente local (decisão de 05/12/2026): o site no ar e o
 * `npm start` gravam no mesmo banco. Para testar sem dados reais: `npm run start:demo`.
 * Configuração do domínio no Supabase e no Google: docs/deploy-cloudflare.md, passo 4.
 */
export const environment = {
  production: true,
  demo: false,
  siteUrl: 'https://ludusactius.com.br',
  supabaseUrl: 'https://cyjbrmjyikliknctmhes.supabase.co',
  supabasePublishableKey: 'sb_publishable_IC9Vgm2fVMz9OfLQEM4B1Q_5yYAJlfh',
};
