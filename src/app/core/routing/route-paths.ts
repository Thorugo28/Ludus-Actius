/** Caminhos de rota em um só lugar (01-arquitetura §6). Use em links e redirecionamentos. */
export const ROTAS = {
  home: '/',
  sobre: '/sobre',
  contato: '/contato',
  entrar: '/entrar',
  authCallback: '/auth/callback',
  acessoNegado: '/acesso-negado',
  app: {
    inicio: '/app',
    treino: (diaId: string) => `/app/treino/${encodeURIComponent(diaId)}`,
    historico: '/app/historico',
    evolucao: '/app/evolucao',
    informacoes: '/app/informacoes',
  },
  painel: {
    raiz: '/painel',
    alunos: '/painel/alunos',
    aluno: (alunoId: string) => `/painel/alunos/${encodeURIComponent(alunoId)}`,
    semana: (alunoId: string, semanaId: string) =>
      `/painel/alunos/${encodeURIComponent(alunoId)}/semanas/${encodeURIComponent(semanaId)}`,
    importar: (alunoId: string) => `/painel/alunos/${encodeURIComponent(alunoId)}/importar`,
    exportar: '/painel/exportar',
  },
} as const;

/** Parâmetro de query usado pelo authGuard para voltar à URL pedida depois do login. */
export const PARAM_VOLTA = 'volta';

/** Só aceita caminhos internos como destino de "volta" (evita redirecionamento aberto). */
export function destinoSeguro(volta: string | null | undefined): string | null {
  if (!volta || !volta.startsWith('/') || volta.startsWith('//') || volta.startsWith('/\\')) {
    return null;
  }
  return volta;
}
