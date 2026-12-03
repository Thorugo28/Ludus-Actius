import { TestBed } from '@angular/core/testing';
import { AuthFacade, CHAVE_SESSAO_MOCK } from './auth.facade';

describe('AuthFacade (mock)', () => {
  beforeEach(() => localStorage.clear());

  it('começa carregando e sem sessão quando nada foi salvo', async () => {
    const auth = TestBed.inject(AuthFacade);
    expect(auth.carregando()).toBe(true);
    await auth.init();
    expect(auth.carregando()).toBe(false);
    expect(auth.autenticado()).toBe(false);
    expect(auth.papel()).toBeNull();
    expect(auth.sessao()).toBeNull();
    expect(auth.iniciais()).toBe('');
  });

  it('restaura o papel salvo no navegador', async () => {
    localStorage.setItem(CHAVE_SESSAO_MOCK, 'treinador');
    const auth = TestBed.inject(AuthFacade);
    await auth.init();
    expect(auth.papel()).toBe('treinador');
    expect(auth.sessao()?.email).toBe('treinador@exemplo.test');
  });

  it('ignora valor inválido salvo', async () => {
    localStorage.setItem(CHAVE_SESSAO_MOCK, 'admin');
    const auth = TestBed.inject(AuthFacade);
    await auth.init();
    expect(auth.papel()).toBeNull();
  });

  it('entra como aluno, calcula as iniciais e sai', async () => {
    const auth = TestBed.inject(AuthFacade);
    await auth.entrarComoMock('aluno');
    expect(auth.papel()).toBe('aluno');
    expect(auth.iniciais()).toBe('AD');
    expect(localStorage.getItem(CHAVE_SESSAO_MOCK)).toBe('aluno');

    await auth.sair();
    expect(auth.autenticado()).toBe(false);
    expect(localStorage.getItem(CHAVE_SESSAO_MOCK)).toBeNull();
  });

  it('segue em memória quando o storage falha', async () => {
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    const auth = TestBed.inject(AuthFacade);
    await auth.init();
    await auth.entrarComoMock('aluno');
    expect(auth.papel()).toBe('aluno');
    set.mockRestore();
    get.mockRestore();
  });
});
