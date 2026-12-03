import { criarAppError, isAppError } from './app-error';
import { ErrorAdapter } from './error-adapter';

describe('ErrorAdapter', () => {
  it('traduz falha de fetch em SEM_CONEXAO', () => {
    const erro = ErrorAdapter.adapt(new TypeError('Failed to fetch'));
    expect(erro.code).toBe('SEM_CONEXAO');
    expect(erro.userMessage).toContain('internet');
    expect(erro.technicalMessage).toBe('TypeError: Failed to fetch');
  });

  it.each([
    ['42501', 'SEM_PERMISSAO'],
    ['PGRST116', 'NAO_ENCONTRADO'],
    ['23505', 'CONFLITO'],
    ['23502', 'DADOS_INVALIDOS'],
    ['23514', 'DADOS_INVALIDOS'],
    ['22P02', 'DADOS_INVALIDOS'],
  ])('mapeia o código do banco %s para %s', (code, esperado) => {
    expect(ErrorAdapter.adapt({ code, message: 'x' }).code).toBe(esperado);
  });

  it.each(['AuthError', 'AuthApiError', 'AuthSessionMissingError'])(
    'trata %s como NAO_AUTENTICADO',
    (name) => {
      expect(ErrorAdapter.adapt({ name, message: 'expirou' }).code).toBe('NAO_AUTENTICADO');
    },
  );

  it.each([
    [0, 'SEM_CONEXAO'],
    [401, 'NAO_AUTENTICADO'],
    [403, 'SEM_PERMISSAO'],
    [404, 'NAO_ENCONTRADO'],
    [409, 'CONFLITO'],
    [503, 'ERRO_SERVIDOR'],
    [418, 'DESCONHECIDO'],
  ])('mapeia o status HTTP %i para %s', (status, esperado) => {
    expect(ErrorAdapter.adapt({ status }).code).toBe(esperado);
  });

  it('cai em DESCONHECIDO para valores que não são objetos', () => {
    expect(ErrorAdapter.adapt('falhou').code).toBe('DESCONHECIDO');
    expect(ErrorAdapter.adapt('falhou').technicalMessage).toBe('falhou');
    expect(ErrorAdapter.adapt(null).technicalMessage).toBe('null');
    expect(ErrorAdapter.adapt(42).technicalMessage).toBe('42');
  });

  it('serializa objetos sem message na mensagem técnica', () => {
    expect(ErrorAdapter.adapt({ detalhe: 1 }).technicalMessage).toBe('{"detalhe":1}');
  });

  it('não quebra com objeto circular', () => {
    const circular: Record<string, unknown> = {};
    circular['eu'] = circular;
    expect(ErrorAdapter.adapt(circular).technicalMessage).toBe('[object Object]');
  });

  it('nunca expõe a mensagem técnica na mensagem para o usuário', () => {
    const erro = ErrorAdapter.adapt(new Error('relation "alunos" does not exist'));
    expect(erro.userMessage).not.toContain('relation');
    expect(erro.title).toBe('Algo deu errado');
  });

  it('devolve o mesmo AppError se ele já foi adaptado', () => {
    const original = ErrorAdapter.adapt({ code: '23505' });
    expect(ErrorAdapter.adapt(original)).toBe(original);
    expect(isAppError(original)).toBe(true);
  });

  it('cria erro a partir de um código, aceitando sobrescrever a mensagem', () => {
    const erro = ErrorAdapter.deCodigo('DADOS_INVALIDOS', { userMessage: 'Carga inválida.' });
    expect(erro.code).toBe('DADOS_INVALIDOS');
    expect(erro.userMessage).toBe('Carga inválida.');
    expect(erro.title).toBe('Dados inválidos');
  });

  it('isAppError recusa objetos comuns', () => {
    expect(isAppError({ code: 'CONFLITO' })).toBe(false);
    expect(isAppError(criarAppError(ErrorAdapter.deCodigo('CONFLITO')))).toBe(true);
  });
});
