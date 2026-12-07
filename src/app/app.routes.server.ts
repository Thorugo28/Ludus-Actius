import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * O que é pré-renderizado no build (HTML pronto, sem depender de JavaScript).
 *
 * Só o site público: o Google (verificação da tela de consentimento OAuth) e buscadores leem
 * o HTML sem rodar o Angular, e a casca vazia da SPA foi reprovada em 07/12/2026.
 * Todo o resto (login, área do aluno, painel) continua só no navegador, servido pelo
 * `index.csr.html` via `worker/index.js`.
 */
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'privacidade', renderMode: RenderMode.Prerender },
  { path: 'termos', renderMode: RenderMode.Prerender },
  { path: '**', renderMode: RenderMode.Client },
];
