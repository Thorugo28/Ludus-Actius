/** Caminhos de rota em um só lugar (01-arquitetura §6). Use em links e redirecionamentos. */
export const ROTAS = {
  home: '/',
  /** Endereços antigos: /sobre vai para a home, /contato para a seção (SECOES_SITE). */
  sobre: '/sobre',
  contato: '/contato',
  /** Páginas legais (exigidas pelo Google para o login OAuth em produção). */
  privacidade: '/privacidade',
  termos: '/termos',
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
    evolucao: (alunoId: string) => `/painel/alunos/${encodeURIComponent(alunoId)}/evolucao`,
    exercicios: '/painel/exercicios',
    exportar: '/painel/exportar',
    treinadores: '/painel/treinadores',
  },
} as const;

/** Seções da home (o site público é uma página só). Use com `routerLink="/"` + `fragment`. */
export const SECOES_SITE = {
  contato: 'contato',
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
