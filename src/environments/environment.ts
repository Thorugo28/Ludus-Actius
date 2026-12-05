/**
 * Ambiente local (npm start). Só valores PÚBLICOS entram aqui (CLAUDE.md, regra 10).
 *
 * supabaseUrl e supabasePublishableKey vêm do painel do Supabase:
 * Project Settings > API Keys (chave "publishable" ou a "anon" legada).
 * São públicas por natureza: quem protege os dados é o RLS do banco.
 * Passo a passo: docs/supabase/passo-a-passo.md.
 */
export const environment = {
  production: false,
  /** true = login e dados falsos (sem Supabase). Use `npm run start:demo`. */
  demo: false,
  siteUrl: 'http://localhost:4200',
  supabaseUrl: 'https://cyjbrmjyikliknctmhes.supabase.co',
  supabasePublishableKey: 'sb_publishable_IC9Vgm2fVMz9OfLQEM4B1Q_5yYAJlfh',
};
