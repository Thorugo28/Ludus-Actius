/** Códigos de erro do front (docs/front/01-arquitetura.md §7). */
export type AppErrorCode =
  | 'SEM_CONEXAO'
  | 'NAO_AUTENTICADO'
  | 'SEM_PERMISSAO'
  | 'NAO_ENCONTRADO'
  | 'CONFLITO'
  | 'DADOS_INVALIDOS'
  | 'ERRO_SERVIDOR'
  | 'DESCONHECIDO';

export type AppErrorSeverity = 'error' | 'warning' | 'info';

/** Erro já traduzido para a interface. `technicalMessage` nunca vai para a tela. */
export interface AppError {
  readonly code: AppErrorCode;
  readonly title: string;
  readonly userMessage: string;
  readonly severity: AppErrorSeverity;
  readonly technicalMessage: string;
}

const MARCA = Symbol('AppError');

/** Cria um AppError marcado, para o adapter reconhecer e não traduzir de novo. */
export function criarAppError(erro: AppError): AppError {
  return Object.freeze({ ...erro, [MARCA]: true });
}

export function isAppError(valor: unknown): valor is AppError {
  return typeof valor === 'object' && valor !== null && MARCA in valor;
}
