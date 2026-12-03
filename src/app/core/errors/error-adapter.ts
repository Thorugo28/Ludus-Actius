import { AppError, AppErrorCode, AppErrorSeverity, criarAppError, isAppError } from './app-error';

interface Mensagem {
  title: string;
  userMessage: string;
  severity: AppErrorSeverity;
}

const MENSAGENS: Record<AppErrorCode, Mensagem> = {
  SEM_CONEXAO: {
    title: 'Sem conexão',
    userMessage: 'Não foi possível falar com o servidor. Confira sua internet e tente de novo.',
    severity: 'warning',
  },
  NAO_AUTENTICADO: {
    title: 'Sessão encerrada',
    userMessage: 'Sua sessão expirou. Entre de novo para continuar.',
    severity: 'warning',
  },
  SEM_PERMISSAO: {
    title: 'Acesso não permitido',
    userMessage: 'Você não tem permissão para fazer isso.',
    severity: 'error',
  },
  NAO_ENCONTRADO: {
    title: 'Não encontrado',
    userMessage: 'O que você procura não existe ou foi removido.',
    severity: 'info',
  },
  CONFLITO: {
    title: 'Registro duplicado',
    userMessage: 'Já existe um registro com esses dados.',
    severity: 'warning',
  },
  DADOS_INVALIDOS: {
    title: 'Dados inválidos',
    userMessage: 'Alguns dados não estão no formato esperado. Revise e tente de novo.',
    severity: 'warning',
  },
  ERRO_SERVIDOR: {
    title: 'Erro no servidor',
    userMessage: 'O servidor teve um problema. Tente de novo em instantes.',
    severity: 'error',
  },
  DESCONHECIDO: {
    title: 'Algo deu errado',
    userMessage: 'Aconteceu um erro inesperado. Tente de novo.',
    severity: 'error',
  },
};

/** Códigos do Postgres/PostgREST mapeados (01-arquitetura §7). */
const CODIGOS_BANCO: Record<string, AppErrorCode> = {
  '42501': 'SEM_PERMISSAO',
  PGRST116: 'NAO_ENCONTRADO',
  '23505': 'CONFLITO',
  '23502': 'DADOS_INVALIDOS',
  '23514': 'DADOS_INVALIDOS',
  '22P02': 'DADOS_INVALIDOS',
};

function ler(objeto: object, chave: string): unknown {
  return (objeto as Record<string, unknown>)[chave];
}

function mensagemTecnica(erro: unknown): string {
  if (erro instanceof Error) return `${erro.name}: ${erro.message}`;
  if (typeof erro === 'string') return erro;
  if (typeof erro === 'object' && erro !== null) {
    const mensagem = ler(erro, 'message');
    if (typeof mensagem === 'string') return mensagem;
    try {
      return JSON.stringify(erro);
    } catch {
      return String(erro);
    }
  }
  return String(erro);
}

function identificar(erro: unknown): AppErrorCode {
  // fetch falhou (sem rede, CORS, DNS)
  if (erro instanceof TypeError && /fetch|network|load failed/i.test(erro.message)) {
    return 'SEM_CONEXAO';
  }
  if (typeof erro !== 'object' || erro === null) return 'DESCONHECIDO';

  const nome = ler(erro, 'name');
  if (nome === 'AuthError' || nome === 'AuthApiError' || nome === 'AuthSessionMissingError') {
    return 'NAO_AUTENTICADO';
  }

  const codigo = ler(erro, 'code');
  if (typeof codigo === 'string' && codigo in CODIGOS_BANCO) {
    return CODIGOS_BANCO[codigo];
  }

  const status = ler(erro, 'status');
  if (typeof status === 'number') {
    if (status === 0) return 'SEM_CONEXAO';
    if (status === 401) return 'NAO_AUTENTICADO';
    if (status === 403) return 'SEM_PERMISSAO';
    if (status === 404) return 'NAO_ENCONTRADO';
    if (status === 409) return 'CONFLITO';
    if (status >= 500) return 'ERRO_SERVIDOR';
  }
  return 'DESCONHECIDO';
}

/**
 * Única peça do front que conhece códigos do Supabase.
 * Tudo que é erro passa por aqui e vira AppError com mensagem em pt-BR.
 */
export const ErrorAdapter = {
  adapt(erro: unknown): AppError {
    if (isAppError(erro)) return erro;
    const code = identificar(erro);
    return criarAppError({ code, ...MENSAGENS[code], technicalMessage: mensagemTecnica(erro) });
  },

  /** Cria um AppError a partir de um código, com a mensagem padrão (ou outra). */
  deCodigo(code: AppErrorCode, sobrescrever: Partial<Omit<AppError, 'code'>> = {}): AppError {
    return criarAppError({
      code,
      ...MENSAGENS[code],
      technicalMessage: code,
      ...sobrescrever,
    });
  },
} as const;
