import { provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular';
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
    expect(screen.getByRole('link', { name: 'Já sou aluno' })).toHaveAttribute('href', '/entrar');
  });
});
