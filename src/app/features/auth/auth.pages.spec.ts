import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { Component } from '@angular/core';
import { provideAuthFake } from '@testing/auth-fake';
import { AcessoNegadoPage } from './acesso-negado/acesso-negado.page';
import { AuthCallbackPage, lerErroDoRetorno } from './auth-callback/auth-callback.page';
import { EntrarPage } from './entrar/entrar.page';

@Component({ template: '' })
class Vazio {}

const rotas = provideRouter([{ path: '**', component: Vazio }]);

describe('EntrarPage', () => {
  it('entra com Google levando a volta pedida', async () => {
    const { fake, provider } = provideAuthFake();
    await render(EntrarPage, { providers: [rotas, provider], inputs: { volta: '/app/historico' } });
    expect(screen.queryByRole('button', { name: 'Sou aluno' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Entrar com Google' }));
    expect(fake.entrarComGoogle).toHaveBeenCalledWith('/app/historico');
    expect(screen.getByRole('button', { name: 'Abrindo o Google…' })).toBeDisabled();
  });

  it('mostra o erro se o Google não abrir', async () => {
    const { fake, provider } = provideAuthFake();
    fake.entrarComGoogle.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await render(EntrarPage, { providers: [rotas, provider] });
    await userEvent.click(screen.getByRole('button', { name: 'Entrar com Google' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/internet/);
    expect(screen.getByRole('button', { name: 'Entrar com Google' })).toBeEnabled();
  });

  it('mostra o motivo vindo do retorno do Google', async () => {
    await render(EntrarPage, {
      providers: [rotas, provideAuthFake().provider],
      inputs: { erro: 'cancelado' },
    });
    expect(screen.getByRole('alert')).toHaveTextContent(/cancelado/);
  });

  it('erro desconhecido usa a mensagem genérica', async () => {
    await render(EntrarPage, {
      providers: [rotas, provideAuthFake().provider],
      inputs: { erro: 'outro' },
    });
    expect(screen.getByRole('alert')).toHaveTextContent(/Não foi possível entrar/);
  });

  describe('modo demonstração', () => {
    function demo() {
      const s = provideAuthFake();
      s.fake.demo = true;
      return s;
    }

    it('aluno entra e vai para a URL de volta da sua área', async () => {
      const { fake, provider } = demo();
      await render(EntrarPage, {
        providers: [rotas, provider],
        inputs: { volta: '/app/historico' },
      });
      expect(screen.queryByRole('button', { name: 'Entrar com Google' })).toBeNull();
      await userEvent.click(screen.getByRole('button', { name: 'Sou aluno' }));
      expect(fake.entrarComoMock).toHaveBeenCalledWith('aluno');
      expect(TestBed.inject(Router).url).toBe('/app/historico');
    });

    it('ignora volta de outra área ou externa', async () => {
      const { provider } = demo();
      await render(EntrarPage, {
        providers: [rotas, provider],
        inputs: { volta: '//mal.example' },
      });
      await userEvent.click(screen.getByRole('button', { name: 'Sou treinador' }));
      expect(TestBed.inject(Router).url).toBe('/painel/alunos');
    });
  });
});

describe('lerErroDoRetorno', () => {
  it('lê o erro da query ou do fragmento', () => {
    expect(lerErroDoRetorno('/auth/callback?code=abc')).toBeNull();
    expect(lerErroDoRetorno('/auth/callback?error=access_denied')).toEqual({
      codigo: 'access_denied',
      descricao: '',
    });
    expect(
      lerErroDoRetorno(
        '/auth/callback#error=server_error&error_description=Acesso+n%C3%A3o+liberado',
      ),
    ).toEqual({ codigo: 'server_error', descricao: 'Acesso não liberado' });
  });
});

describe('AuthCallbackPage', () => {
  afterEach(() => history.replaceState(null, '', '/'));

  async function renderizar(fake: ReturnType<typeof provideAuthFake>, url = '/auth/callback') {
    history.replaceState(null, '', url);
    await render(AuthCallbackPage, { providers: [rotas, fake.provider] });
  }

  it('redireciona conforme o papel', async () => {
    await renderizar(provideAuthFake('treinador'));
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/painel/alunos'));
  });

  it('volta para a tela pedida antes do login, se for da área do papel', async () => {
    const s = provideAuthFake('aluno');
    s.fake.voltaGuardada.set('/app/historico');
    await renderizar(s);
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/app/historico'));
  });

  it('sem sessão volta para o login', async () => {
    await renderizar(provideAuthFake(null));
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/entrar'));
  });

  it('logado sem convite vai para acesso não liberado', async () => {
    const s = provideAuthFake();
    s.fake.semConvite();
    await renderizar(s);
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/acesso-negado'));
  });

  it('recusado pelo hook do banco vai para acesso não liberado', async () => {
    await renderizar(
      provideAuthFake(),
      '/auth/callback?error=server_error&error_description=Acesso+n%C3%A3o+liberado%3A+sem+convite',
    );
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/acesso-negado'));
  });

  it('login cancelado ou outra falha volta para o login com o motivo', async () => {
    await renderizar(provideAuthFake(), '/auth/callback?error=access_denied');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/entrar?erro=cancelado'));
  });

  it('outra falha do Google', async () => {
    await renderizar(provideAuthFake(), '/auth/callback#error=server_error');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/entrar?erro=falhou'));
  });
});

describe('AcessoNegadoPage', () => {
  it('trocar de conta sai e volta para o login', async () => {
    const { fake, provider } = provideAuthFake('aluno');
    await render(AcessoNegadoPage, { providers: [rotas, provider] });
    await userEvent.click(screen.getByRole('button', { name: 'Entrar com outra conta' }));
    expect(fake.sair).toHaveBeenCalled();
    expect(TestBed.inject(Router).url).toBe('/entrar');
  });
});
