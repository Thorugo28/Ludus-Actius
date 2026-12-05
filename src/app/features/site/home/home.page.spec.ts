import { provideRouter } from '@angular/router';
import { render, screen, within } from '@testing-library/angular';
import { ContatoSecaoComponent } from './components/contato-secao.component';
import { HomePage } from './home.page';

describe('HomePage', () => {
  it('mostra o hero com as chamadas', async () => {
    await render(HomePage, { providers: [provideRouter([])] });
    expect(
      screen.getByRole('heading', { name: 'Consultoria online de treinamento desportivo' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Planejamento periodizado para atletas de diversas modalidades/),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Quero fazer parte' })).toHaveAttribute(
      'href',
      '/#contato',
    );
    expect(screen.getByRole('link', { name: 'Já sou aluno' })).toHaveAttribute('href', '/entrar');
  });

  it('tem as seções da POC com as correções do Miguel', async () => {
    const { container } = await render(HomePage, { providers: [provideRouter([])] });
    expect(screen.getByRole('heading', { name: 'Como funciona' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(3);
    expect(screen.getByText(/Resultados constantes e base sólida\./)).toBeInTheDocument();

    const sobre = container.querySelector('#sobre') as HTMLElement;
    expect(within(sobre).getByRole('heading', { name: 'Conheça-nos' })).toBeInTheDocument();
    expect(
      within(sobre)
        .getAllByRole('heading', { level: 3 })
        .map((h) => h.textContent),
    ).toEqual(['Equipe Ludus']);

    const contato = container.querySelector('#contato') as HTMLElement;
    expect(
      within(contato).getByRole('heading', { name: 'Faça parte do Ludus!' }),
    ).toBeInTheDocument();
  });

  it('nunca cita treinador por nome (regra do CREF)', async () => {
    const { container } = await render(HomePage, { providers: [provideRouter([])] });
    expect(container.textContent).not.toMatch(/Miguel|Guilherme|Pita|Gortz/i);
  });
});

describe('ContatoSecaoComponent', () => {
  it('mostra "Em breve" nos canais sem dado e esconde o botão do WhatsApp', async () => {
    await render(ContatoSecaoComponent, {
      inputs: {
        canais: [
          { id: 'whatsapp', rotulo: 'WhatsApp', valor: null, href: null, externo: true },
          { id: 'email', rotulo: 'E-mail', valor: null, href: null, externo: false },
        ],
      },
    });
    expect(screen.getAllByText('Em breve')).toHaveLength(2);
    expect(screen.queryByRole('link', { name: 'Falar no WhatsApp' })).not.toBeInTheDocument();
  });

  it('canais preenchidos viram links', async () => {
    await render(ContatoSecaoComponent, {
      inputs: {
        canais: [
          {
            id: 'whatsapp',
            rotulo: 'WhatsApp',
            valor: '(11) 95555-0123',
            href: 'https://wa.me/5511955550123',
            externo: true,
          },
          {
            id: 'email',
            rotulo: 'E-mail',
            valor: 'contato@ludus.com.br',
            href: 'mailto:contato@ludus.com.br',
            externo: false,
          },
        ],
      },
    });
    expect(screen.getByRole('link', { name: '(11) 95555-0123' })).toHaveAttribute(
      'target',
      '_blank',
    );
    expect(screen.getByRole('link', { name: 'contato@ludus.com.br' })).not.toHaveAttribute(
      'target',
    );
    expect(screen.getByRole('link', { name: 'Falar no WhatsApp' })).toHaveAttribute(
      'href',
      'https://wa.me/5511955550123',
    );
  });
});
