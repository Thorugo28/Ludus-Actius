import { TestBed } from '@angular/core/testing';
import { provideSupabaseFake, SupabaseFake } from '@testing/supabase-fake';
import { SUPABASE_CLIENT, criarSupabaseClient } from '@core/supabase/supabase.client';
import { AuthRepository } from './auth.repository';

describe('AuthRepository', () => {
  let fake: SupabaseFake;
  let repo: AuthRepository;

  beforeEach(() => {
    TestBed.resetTestingModule();
    const s = provideSupabaseFake();
    fake = s.fake;
    TestBed.configureTestingModule({ providers: [s.provider] });
    repo = TestBed.inject(AuthRepository);
  });

  it('lê a sessão do Supabase', async () => {
    expect(await repo.sessaoAtual()).toBeNull();
    fake.auth.getSession.mockResolvedValueOnce({
      data: { session: { user: { id: 'u1', email: 'a@x.com' } } },
      error: null,
    } as never);
    expect(await repo.sessaoAtual()).toEqual({ usuarioId: 'u1', email: 'a@x.com' });
    fake.auth.getSession.mockResolvedValueOnce({
      data: { session: null },
      error: { name: 'AuthError' },
    } as never);
    await expect(repo.sessaoAtual()).rejects.toMatchObject({ name: 'AuthError' });
  });

  it('meu_acesso vira Perfil; sem papel ou aluno sem vínculo vira nulo', async () => {
    const linha = {
      perfil_id: 'u1',
      nome: 'Ana',
      email: 'a@x.com',
      papel: 'aluno',
      aluno_id: 'a1',
      ativo: false,
    };
    fake.responder('rpc:meu_acesso', { data: [linha] });
    expect(await repo.meuAcesso()).toEqual({
      id: 'u1',
      nome: 'Ana',
      email: 'a@x.com',
      papel: 'aluno',
      alunoId: 'a1',
      ativo: false,
      admin: false,
    });
    // Treinador mestre que também é aluno.
    fake.responder('rpc:meu_acesso', {
      data: [{ ...linha, papel: 'treinador', treinador: true, admin: true }],
    });
    expect(await repo.meuAcesso()).toMatchObject({
      papel: 'treinador',
      alunoId: 'a1',
      admin: true,
    });
    fake.responder('rpc:meu_acesso', { data: [{ ...linha, papel: null }] });
    expect(await repo.meuAcesso()).toBeNull();
    fake.responder('rpc:meu_acesso', { data: [{ ...linha, aluno_id: null }] });
    expect(await repo.meuAcesso()).toBeNull();
    fake.responder('rpc:meu_acesso', { data: [] });
    expect(await repo.meuAcesso()).toBeNull();
    fake.responder('rpc:meu_acesso', {
      data: [
        { ...linha, papel: 'treinador', aluno_id: null, ativo: null, nome: null, email: null },
      ],
    });
    expect(await repo.meuAcesso()).toMatchObject({
      papel: 'treinador',
      nome: '',
      email: '',
      ativo: true,
    });
    fake.responder('rpc:meu_acesso', { error: { code: '42501' } });
    await expect(repo.meuAcesso()).rejects.toEqual({ code: '42501' });
  });

  it('entra com Google pedindo a escolha de conta', async () => {
    await repo.entrarComGoogle('http://localhost:4200/auth/callback');
    expect(fake.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: {
        redirectTo: 'http://localhost:4200/auth/callback',
        queryParams: { prompt: 'select_account' },
      },
    });
    fake.auth.signInWithOAuth.mockResolvedValueOnce({
      data: {},
      error: { name: 'AuthError' },
    } as never);
    await expect(repo.entrarComGoogle('x')).rejects.toBeTruthy();
  });

  it('sai e repassa erro', async () => {
    await repo.sair();
    expect(fake.auth.signOut).toHaveBeenCalled();
    fake.auth.signOut.mockResolvedValueOnce({ error: { name: 'AuthError' } } as never);
    await expect(repo.sair()).rejects.toBeTruthy();
  });

  it('traduz os eventos de sessão e permite parar de ouvir', () => {
    const eventos: string[] = [];
    const parar = repo.aoMudarSessao((e) => eventos.push(e));
    const callback = (
      fake.auth.onAuthStateChange.mock.calls[0] as unknown as [(e: string) => void]
    )[0];
    callback('SIGNED_IN');
    callback('SIGNED_OUT');
    callback('TOKEN_REFRESHED');
    expect(eventos).toEqual(['entrou', 'saiu', 'outro']);
    parar();
  });

  it('sem Supabase configurado não quebra ao ser criado; o erro sai na leitura da sessão', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SUPABASE_CLIENT,
          useFactory: () => criarSupabaseClient('', ''),
        },
      ],
    });
    const semConfig = TestBed.inject(AuthRepository);
    await expect(semConfig.sessaoAtual()).rejects.toThrow(/Supabase não configurado/);
  });
});
