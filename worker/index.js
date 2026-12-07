// Worker do site na Cloudflare (wrangler.jsonc). Só roda quando o pedido NÃO é um arquivo
// do build: os arquivos estáticos e as páginas pré-renderizadas (/, /privacidade, /termos)
// saem direto dos static assets, sem passar por aqui.
//
// O resto (/entrar, /auth/callback, /app/..., /painel/...) é rota da SPA: devolve a casca
// do Angular sem pré-renderização (index.csr.html), com status 200. Não usamos o
// `not_found_handling: single-page-application` porque ele devolveria o index.html, que
// agora é a home pré-renderizada.
export default {
  async fetch(request, env) {
    // Arquivo que não existe (ex.: chunk de um build antigo) é 404 de verdade, não a casca.
    if (/\.[a-z0-9]+$/i.test(new URL(request.url).pathname)) {
      return new Response('Não encontrado', { status: 404 });
    }
    // Com html_handling drop-trailing-slash, index.csr.html é servido em /index.csr.
    const casca = new URL('/index.csr', request.url);
    const resposta = await env.ASSETS.fetch(new Request(casca, { headers: request.headers }));
    return new Response(resposta.body, {
      status: 200,
      headers: resposta.headers,
    });
  },
};
