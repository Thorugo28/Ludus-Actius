import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  PartialMatchRouteSnapshot,
  provideRouter,
  Route,
  Router,
  RouterStateSnapshot,
  UrlSegment,
  UrlTree,
} from '@angular/router';
import { provideAuthFake } from '@testing/auth-fake';
import { anonGuard, areaDoPapel, authGuard, papelGuard } from './auth.guards';
import { Papel } from './auth.types';

function configurar(papel: Papel | null): void {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), provideAuthFake(papel).provider],
  });
}

const rota = {} as ActivatedRouteSnapshot;
const estado = (url: string) => ({ url }) as RouterStateSnapshot;
const serializar = (r: unknown) => TestBed.inject(Router).serializeUrl(r as UrlTree);

describe('areaDoPapel', () => {
  it('leva cada papel para sua área', () => {
    expect(areaDoPapel('treinador')).toBe('/painel/alunos');
    expect(areaDoPapel('aluno')).toBe('/app');
  });
});

describe('authGuard', () => {
  it('deixa passar com sessão', () => {
    configurar('aluno');
    expect(TestBed.runInInjectionContext(() => authGuard(rota, estado('/app')))).toBe(true);
  });

  it('logado sem convite vai para /acesso-negado', () => {
    const { fake, provider } = provideAuthFake();
    fake.semConvite();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provider] });
    const resultado = TestBed.runInInjectionContext(() => authGuard(rota, estado('/app')));
    expect(serializar(resultado)).toBe('/acesso-negado');
  });

  it('sem sessão manda para /entrar com a URL de volta', () => {
    configurar(null);
    const resultado = TestBed.runInInjectionContext(() =>
      authGuard(rota, estado('/app/historico')),
    );
    expect(serializar(resultado)).toBe('/entrar?volta=%2Fapp%2Fhistorico');
  });
});

describe('papelGuard', () => {
  it('deixa passar o papel certo', () => {
    configurar('treinador');
    const guard = papelGuard('treinador');
    expect(TestBed.runInInjectionContext(() => guard(rota, estado('/painel')))).toBe(true);
  });

  it('manda o papel errado para a sua área', () => {
    configurar('aluno');
    const guard = papelGuard('treinador');
    expect(serializar(TestBed.runInInjectionContext(() => guard(rota, estado('/painel'))))).toBe(
      '/app',
    );
  });

  it('sem papel manda para o login', () => {
    configurar(null);
    const guard = papelGuard('aluno');
    expect(serializar(TestBed.runInInjectionContext(() => guard(rota, estado('/app'))))).toBe(
      '/entrar',
    );
  });
});

describe('anonGuard', () => {
  const segmentos: UrlSegment[] = [];

  it('deixa anônimo abrir /entrar', () => {
    configurar(null);
    expect(
      TestBed.runInInjectionContext(() =>
        anonGuard({} as Route, segmentos, {} as PartialMatchRouteSnapshot),
      ),
    ).toBe(true);
  });

  it('leva quem já entrou para sua área', () => {
    configurar('treinador');
    const resultado = TestBed.runInInjectionContext(() =>
      anonGuard({} as Route, segmentos, {} as PartialMatchRouteSnapshot),
    );
    expect(serializar(resultado)).toBe('/painel/alunos');
  });
});
