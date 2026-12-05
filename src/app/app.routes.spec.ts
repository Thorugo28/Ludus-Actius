import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideAuthFake } from '@testing/auth-fake';
import { routes } from './app.routes';

describe('rotas da aplicação', () => {
  async function navegar(url: string, papel: 'aluno' | 'treinador' | null): Promise<string> {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideAuthFake(papel).provider],
    });
    const router = TestBed.inject(Router);
    await router.navigateByUrl(url);
    return router.url;
  }

  it.each([
    ['/', null, '/'],
    ['/sobre', null, '/'],
    ['/contato', null, '/#contato'],
    ['/app', null, '/entrar?volta=%2Fapp'],
    ['/app/treino/d1', 'aluno', '/app/treino/d1'],
    // O treinador da demonstração também é aluno: entra nas duas áreas.
    ['/app/informacoes', 'treinador', '/app/informacoes'],
    ['/painel/treinadores', 'treinador', '/painel/treinadores'],
    ['/painel', 'treinador', '/painel/alunos'],
    ['/painel/alunos/a1/semanas/s1', 'treinador', '/painel/alunos/a1/semanas/s1'],
    ['/painel/exportar', 'aluno', '/app'],
    ['/entrar', 'aluno', '/app'],
    ['/acesso-negado', null, '/acesso-negado'],
    ['/qualquer-coisa', null, '/qualquer-coisa'],
  ] as const)('%s com papel %s termina em %s', async (url, papel, esperado) => {
    expect(await navegar(url, papel)).toBe(esperado);
  });
});
