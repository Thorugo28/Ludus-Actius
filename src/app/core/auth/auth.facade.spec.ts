import { TestBed } from '@angular/core/testing';
import { Perfil } from './auth.types';
import {
  AuthFacade,
  AuthFacadeDemo,
  AuthFacadeSupabase,
  CHAVE_SESSAO_MOCK,
  CHAVE_VOLTA,
} from './auth.facade';
import { AuthRepository, EventoSessao } from './auth.repository';

const ALUNO: Perfil = {
  id: 'u1',
  nome: 'Ana Souza',
  email: 'ana@x.com',
  papel: 'aluno',
  alunoId: 'a1',
  ativo: true,
};

function repoFake() {
  let ouvinte: ((e: EventoSessao) => void) | null = null;
  const repo = {
    sessaoAtual: vi.fn(
      async () =>
        ({ usuarioId: 'u1', email: 'ana@x.com' }) as { usuarioId: string; email: string } | null,
    ),
    meuAcesso: vi.fn(async () => ALUNO as Perfil | null),
    entrarComGoogle: vi.fn(async () => undefined),
    sair: vi.fn(async () => undefined),
    aoMudarSessao: vi.fn((fn: (e: EventoSessao) => void) => {
      ouvinte = fn;
      return vi.fn();
    }),
    emitir: (e: EventoSessao) => ouvinte?.(e),
  };
  return repo;
}

describe('AuthFacade (Supabase)', () => {
  let repo: ReturnType<typeof repoFake>;
  let auth: AuthFacade;

  beforeEach(() => {
    sessionStorage.clear();
    repo = repoFake();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthRepository, useValue: repo },
        { provide: AuthFacade, useClass: AuthFacadeSupabase },
      ],
    });
    auth = TestBed.inject(AuthFacade);
  });

  afterEach(() => vi.useRealTimers());

  it('o padrão (sem modo demonstração) é a fachada do Supabase', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: AuthRepository, useValue: repo }] });
    expect(TestBed.inject(AuthFacade)).toBeInstanceOf(AuthFacadeSupabase);
  });

  it('com sessão carrega o papel pelo meu_acesso', async () => {
    expect(auth.carregando()).toBe(true);
    await auth.init();
    expect(auth.carregando()).toBe(false);
    expect(auth.demo).toBe(false);
    expect(auth.papel()).toBe('aluno');
    expect(auth.iniciais()).toBe('AS');
    expect(auth.sessao()?.email).toBe('ana@x.com');
    expect(auth.semAcesso()).toBe(false);
  });

  it('sem sessão fica como visitante e não chama o banco', async () => {
    repo.sessaoAtual.mockResolvedValue(null);
    await auth.init();
    expect(auth.autenticado()).toBe(false);
    expect(repo.meuAcesso).not.toHaveBeenCalled();
  });

  it('logado sem convite marca semAcesso', async () => {
    repo.meuAcesso.mockResolvedValue(null);
    await auth.init();
    expect(auth.autenticado()).toBe(false);
    expect(auth.semAcesso()).toBe(true);
  });

  it('falha ao ler a sessão segue como visitante', async () => {
    const erro = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    repo.sessaoAtual.mockRejectedValue(new Error('Supabase não configurado'));
    await auth.init();
    expect(auth.carregando()).toBe(false);
    expect(auth.autenticado()).toBe(false);
    erro.mockRestore();
  });

  it('reage a login em outra aba e a logout', async () => {
    vi.useFakeTimers();
    repo.sessaoAtual.mockResolvedValueOnce(null);
    await auth.init();
    repo.emitir('entrou');
    await vi.runAllTimersAsync();
    expect(auth.papel()).toBe('aluno');
    repo.emitir('outro');
    repo.emitir('saiu');
    await vi.runAllTimersAsync();
    expect(auth.autenticado()).toBe(false);
  });

  it('entrar guarda a volta e manda para o Google com o callback', async () => {
    await auth.entrarComGoogle('/app/historico');
    expect(repo.entrarComGoogle).toHaveBeenCalledWith(`${location.origin}/auth/callback`);
    expect(sessionStorage.getItem(CHAVE_VOLTA)).toBe('/app/historico');
    expect(auth.consumirVolta()).toBe('/app/historico');
    expect(auth.consumirVolta()).toBeNull();
    await auth.entrarComGoogle(null);
    expect(sessionStorage.getItem(CHAVE_VOLTA)).toBeNull();
  });

  it('sair limpa mesmo se o Supabase falhar', async () => {
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await auth.init();
    repo.sair.mockRejectedValue(new Error('sem rede'));
    await auth.sair();
    expect(auth.autenticado()).toBe(false);
    expect(auth.sessao()).toBeNull();
    aviso.mockRestore();
  });

  it('login de demonstração é recusado', async () => {
    await expect(auth.entrarComoMock('aluno')).rejects.toThrow(/demonstração/);
  });

  it('storage bloqueado não quebra a volta', () => {
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    expect(auth.consumirVolta()).toBeNull();
    expect(() =>
      (auth as unknown as { guardarVolta(v: string): void }).guardarVolta('/app'),
    ).not.toThrow();
    get.mockRestore();
    set.mockRestore();
  });
});

describe('AuthFacade (demonstração)', () => {
  let auth: AuthFacade;

  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: AuthFacade, useClass: AuthFacadeDemo }],
    });
    auth = TestBed.inject(AuthFacade);
  });

  it('começa carregando e sem sessão quando nada foi salvo', async () => {
    expect(auth.carregando()).toBe(true);
    await auth.init();
    expect(auth.carregando()).toBe(false);
    expect(auth.demo).toBe(true);
    expect(auth.autenticado()).toBe(false);
    expect(auth.papel()).toBeNull();
    expect(auth.sessao()).toBeNull();
    expect(auth.iniciais()).toBe('');
  });

  it('restaura o papel salvo no navegador', async () => {
    localStorage.setItem(CHAVE_SESSAO_MOCK, 'treinador');
    await auth.init();
    expect(auth.papel()).toBe('treinador');
    expect(auth.sessao()?.email).toBe('treinador@exemplo.test');
  });

  it('ignora valor inválido salvo', async () => {
    localStorage.setItem(CHAVE_SESSAO_MOCK, 'admin');
    await auth.init();
    expect(auth.papel()).toBeNull();
  });

  it('entra como aluno, calcula as iniciais e sai', async () => {
    await auth.entrarComoMock('aluno');
    expect(auth.papel()).toBe('aluno');
    expect(auth.iniciais()).toBe('AD');
    expect(localStorage.getItem(CHAVE_SESSAO_MOCK)).toBe('aluno');
    await auth.sair();
    expect(auth.autenticado()).toBe(false);
    expect(localStorage.getItem(CHAVE_SESSAO_MOCK)).toBeNull();
  });

  it('Google é recusado no modo demonstração', async () => {
    await expect(auth.entrarComGoogle()).rejects.toThrow(/demonstração/);
  });

  it('segue em memória quando o storage falha', async () => {
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    await auth.init();
    await auth.entrarComoMock('aluno');
    expect(auth.papel()).toBe('aluno');
    set.mockRestore();
    get.mockRestore();
  });
});
