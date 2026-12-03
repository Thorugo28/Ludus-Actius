import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { Component } from '@angular/core';
import { provideAuthFake } from '@testing/auth-fake';
import { AcessoNegadoPage } from './acesso-negado/acesso-negado.page';
import { AuthCallbackPage } from './auth-callback/auth-callback.page';
import { EntrarPage } from './entrar/entrar.page';

@Component({ template: '' })
class Vazio {}

const rotas = provideRouter([{ path: '**', component: Vazio }]);

describe('EntrarPage', () => {
  it('o botão do Google fica desabilitado até a etapa 3', async () => {
    await render(EntrarPage, { providers: [rotas, provideAuthFake().provider] });
    expect(screen.getByRole('button', { name: 'Entrar com Google' })).toBeDisabled();
  });

  it('aluno entra e vai para a URL de volta da sua área', async () => {
    const { fake, provider } = provideAuthFake();
    await render(EntrarPage, { providers: [rotas, provider], inputs: { volta: '/app/historico' } });
    await userEvent.click(screen.getByRole('button', { name: 'Sou aluno' }));
    expect(fake.entrarComoMock).toHaveBeenCalledWith('aluno');
    expect(TestBed.inject(Router).url).toBe('/app/historico');
  });

  it('ignora volta de outra área ou externa', async () => {
    const { provider } = provideAuthFake();
    await render(EntrarPage, { providers: [rotas, provider], inputs: { volta: '//mal.example' } });
    await userEvent.click(screen.getByRole('button', { name: 'Sou treinador' }));
    expect(TestBed.inject(Router).url).toBe('/painel/alunos');
  });
});

describe('AuthCallbackPage', () => {
  it('redireciona conforme o papel', async () => {
    await render(AuthCallbackPage, { providers: [rotas, provideAuthFake('treinador').provider] });
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/painel/alunos'));
  });

  it('sem sessão volta para o login', async () => {
    await render(AuthCallbackPage, { providers: [rotas, provideAuthFake(null).provider] });
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/entrar'));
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
