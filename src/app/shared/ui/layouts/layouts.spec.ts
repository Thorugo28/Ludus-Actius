import { Component } from '@angular/core';
import { provideRouter, Router, TitleStrategy } from '@angular/router';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { BehaviorSubject } from 'rxjs';
import { TestBed } from '@angular/core/testing';
import { PageTitleStrategy } from '@core/routing/page-title.strategy';
import { provideAuthFake } from '@testing/auth-fake';
import { AppLayoutComponent } from './app-layout/app-layout.component';
import { PainelLayoutComponent } from './painel-layout/painel-layout.component';
import { SiteLayoutComponent } from './site-layout/site-layout.component';

@Component({ template: '<p>conteúdo da página</p>' })
class Pagina {}

const titulo = { provide: TitleStrategy, useExisting: PageTitleStrategy };

describe('SiteLayoutComponent', () => {
  it('tem cabeçalho com Entrar, conteúdo e rodapé com versão', async () => {
    await render(SiteLayoutComponent, {
      providers: [provideRouter([]), provideAuthFake().provider],
    });
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar');
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByText(/^v\d+\.\d+\.\d+$/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /página inicial/ })).toHaveAttribute('href', '/');
  });

  it('rodapé leva à política de privacidade e aos termos (exigência do Google)', async () => {
    await render(SiteLayoutComponent, {
      providers: [provideRouter([]), provideAuthFake().provider],
    });
    const rodape = screen.getByRole('contentinfo');
    expect(within(rodape).getByRole('link', { name: 'Política de privacidade' })).toHaveAttribute(
      'href',
      '/privacidade',
    );
    expect(within(rodape).getByRole('link', { name: 'Termos de uso' })).toHaveAttribute(
      'href',
      '/termos',
    );
  });

  it('volta a rolagem do conteúdo para o topo ao trocar de página', async () => {
    const { navigate } = await render(SiteLayoutComponent, {
      providers: [
        provideRouter([{ path: 'termos', component: Pagina }]),
        provideAuthFake().provider,
      ],
    });
    const main = screen.getByRole('main');
    const scrollTo = vi.fn();
    main.scrollTo = scrollTo;
    await navigate('/termos');
    expect(scrollTo).toHaveBeenCalledWith({ top: 0 });
  });

  it.each([
    ['aluno', 'Minha área', '/app'],
    ['treinador', 'Painel', '/painel/alunos'],
  ] as const)('logado como %s, "Entrar" vira "%s"', async (papel, rotulo, href) => {
    await render(SiteLayoutComponent, {
      providers: [provideRouter([]), provideAuthFake(papel).provider],
    });
    expect(screen.queryByRole('link', { name: 'Entrar' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: rotulo })).toHaveAttribute('href', href);
  });
});

describe('AppLayoutComponent', () => {
  async function renderizar() {
    const { fake, provider } = provideAuthFake('aluno');
    const resultado = await render(AppLayoutComponent, {
      providers: [
        provider,
        titulo,
        provideRouter([
          { path: 'app/historico', title: 'Histórico', component: Pagina },
          { path: '', component: Pagina },
        ]),
      ],
    });
    return { ...resultado, fake };
  }

  it('mostra o título da rota, a barra do aluno e o conteúdo', async () => {
    const { navigate, fixture } = await renderizar();
    await navigate('/app/historico');
    fixture.detectChanges();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Histórico');
    expect(screen.getByRole('link', { name: /página inicial do site/ })).toHaveAttribute(
      'href',
      '/',
    );
    const nav = screen.getByRole('navigation', { name: 'Navegação do aluno' });
    expect(within(nav).getAllByRole('link')).toHaveLength(4);
  });

  it('sair encerra a sessão e volta para o site', async () => {
    const { fake } = await renderizar();
    const router = TestBed.inject(Router);
    await userEvent.click(screen.getByRole('button', { name: 'Conta de Aluno Demo' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: /Sair/ }));
    expect(fake.sair).toHaveBeenCalled();
    expect(router.url).toBe('/');
  });
});

describe('PainelLayoutComponent', () => {
  const estado = new BehaviorSubject<BreakpointState>({ matches: false, breakpoints: {} });

  async function renderizar(celular: boolean) {
    estado.next({ matches: celular, breakpoints: {} });
    const { fake, provider } = provideAuthFake('treinador');
    const resultado = await render(PainelLayoutComponent, {
      providers: [
        provider,
        provideRouter([{ path: '', component: Pagina }]),
        { provide: BreakpointObserver, useValue: { observe: () => estado } },
      ],
    });
    return { ...resultado, fake };
  }

  it('no desktop recolhe e expande a navegação lateral', async () => {
    const { container } = await renderizar(false);
    const lateral = container.querySelector('#painel-nav')!;
    const botao = screen.getByRole('button', { name: 'Recolher menu' });
    expect(botao).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(botao);
    expect(lateral).toHaveClass('recolhida');
    expect(screen.getByRole('button', { name: 'Abrir menu' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('no celular abre a gaveta e fecha pelo fundo ou pelo Esc', async () => {
    const { container, fixture } = await renderizar(true);
    const lateral = container.querySelector('#painel-nav')!;
    expect(lateral).toHaveAttribute('inert');

    await userEvent.click(screen.getByRole('button', { name: 'Abrir menu' }));
    expect(lateral).toHaveClass('aberta');
    expect(lateral).not.toHaveAttribute('inert');

    await userEvent.click(container.querySelector('.scrim')!);
    expect(lateral).not.toHaveClass('aberta');

    await userEvent.click(screen.getByRole('button', { name: 'Abrir menu' }));
    fixture.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(lateral).not.toHaveClass('aberta');
  });

  it('mostra o nome e sai', async () => {
    const { fake } = await renderizar(false);
    expect(screen.getByText('Treinador Demo')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /página inicial do site/ })).toHaveAttribute(
      'href',
      '/',
    );
    await userEvent.click(screen.getByRole('button', { name: /Sair/ }));
    expect(fake.sair).toHaveBeenCalled();
  });
});

describe('troca de área (treinador que também é aluno)', () => {
  const desktop = {
    provide: BreakpointObserver,
    useValue: { observe: () => new BehaviorSubject({ matches: false, breakpoints: {} }) },
  };

  it('no painel: "Minha área" e, para o mestre, "Treinadores"', async () => {
    const { fake, provider } = provideAuthFake('treinador');
    const { fixture } = await render(PainelLayoutComponent, {
      providers: [provider, provideRouter([{ path: '', component: Pagina }]), desktop],
    });
    expect(screen.getByRole('link', { name: /Minha área/ })).toHaveAttribute('href', '/app');
    const nav = screen.getByRole('navigation', { name: 'Navegação do painel' });
    expect(within(nav).getByRole('link', { name: /Treinadores/ })).toBeInTheDocument();

    fake.comoPerfil({ id: 't2', nome: 'Comum', email: 't@x.test', papel: 'treinador' });
    fixture.detectChanges();
    expect(screen.queryByRole('link', { name: /Minha área/ })).toBeNull();
    expect(within(nav).queryByRole('link', { name: /Treinadores/ })).toBeNull();
  });

  it('na área do aluno: "Painel do treinador" no menu da conta', async () => {
    await render(AppLayoutComponent, {
      providers: [
        provideAuthFake('treinador').provider,
        titulo,
        provideRouter([{ path: '', component: Pagina }]),
      ],
    });
    await userEvent.click(screen.getByRole('button', { name: 'Conta de Treinador Demo' }));
    expect(await screen.findByRole('menuitem', { name: /Painel do treinador/ })).toHaveAttribute(
      'href',
      '/painel/alunos',
    );
  });
});
