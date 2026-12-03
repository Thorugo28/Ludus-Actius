import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { provideRouter } from '@angular/router';
import { SideNavComponent } from './side-nav.component';

const itens = [{ rota: '/painel/alunos', rotulo: 'Alunos', icone: 'group' }];

describe('SideNavComponent', () => {
  it('mostra o rótulo e avisa quando navega', async () => {
    const navegou = vi.fn();
    await render(SideNavComponent, {
      inputs: { itens },
      on: { navegou },
      // Rota coringa: o clique navega de verdade e não pode cair em "rota inexistente".
      providers: [provideRouter([{ path: '**', children: [] }])],
    });
    const link = screen.getByRole('link', { name: /Alunos/ });
    expect(screen.getByText('Alunos')).not.toHaveClass('visually-hidden');
    await userEvent.click(link);
    expect(navegou).toHaveBeenCalled();
  });

  it('recolhida esconde o texto visualmente, mas mantém o nome acessível', async () => {
    const { fixture } = await render(SideNavComponent, {
      inputs: { itens, recolhida: true },
      providers: [provideRouter([])],
    });
    expect(fixture.nativeElement).toHaveClass('recolhida');
    expect(screen.getByText('Alunos', { selector: '.texto' })).toHaveClass('visually-hidden');
    expect(screen.getByRole('link', { name: /Alunos/ })).toBeInTheDocument();
  });
});
