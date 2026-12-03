import { render, screen } from '@testing-library/angular';
import { provideRouter } from '@angular/router';
import { BottomNavComponent } from './bottom-nav.component';

describe('BottomNavComponent', () => {
  it('mostra um link por item, com rótulo', async () => {
    await render(BottomNavComponent, {
      inputs: {
        itens: [
          { rota: '/app', rotulo: 'Início', icone: 'home', exato: true },
          { rota: '/app/historico', rotulo: 'Histórico', icone: 'history' },
        ],
        rotulo: 'Navegação do aluno',
      },
      providers: [provideRouter([])],
    });
    const nav = screen.getByRole('navigation', { name: 'Navegação do aluno' });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Início/ })).toHaveAttribute('href', '/app');
    expect(screen.getByRole('link', { name: /Histórico/ })).toHaveAttribute(
      'href',
      '/app/historico',
    );
  });
});
