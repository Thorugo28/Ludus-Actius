import { render, screen } from '@testing-library/angular';
import { LogoComponent } from './logo/logo.component';
import { PageHeaderComponent } from './page-header/page-header.component';
import { SurfaceComponent } from './surface/surface.component';

describe('LogoComponent', () => {
  it('mostra o nome e o ano por padrão', async () => {
    await render(LogoComponent);
    expect(screen.getByText('LUDUS ACTIUS')).toBeInTheDocument();
    expect(screen.getByText('MMXIV')).toBeInTheDocument();
  });

  it('só o capacete mantém o nome para leitor de tela', async () => {
    const { fixture } = await render(LogoComponent, {
      inputs: { mostrarNome: false, fundo: 'escuro', tamanho: 'sm' },
    });
    expect(screen.getByText('Ludus Actius')).toHaveClass('visually-hidden');
    expect(fixture.nativeElement).toHaveClass('sobre-escuro', 'tamanho-sm');
  });

  it('usa o símbolo vetorial da marca conforme o fundo', async () => {
    const { container, fixture } = await render(LogoComponent);
    const img = () => container.querySelector('img.capacete');
    expect(img()).toHaveAttribute('src', 'marca/ludus-simbolo-fundo-escuro.svg');
    expect(img()).toHaveAttribute('alt', '');

    fixture.componentRef.setInput('fundo', 'claro');
    fixture.detectChanges();
    expect(img()).toHaveAttribute('src', 'marca/ludus-simbolo.svg');
    expect(fixture.nativeElement).not.toHaveClass('sobre-escuro');
  });
});

describe('PageHeaderComponent', () => {
  it('mostra título, subtítulo e faixas', async () => {
    const { fixture } = await render(PageHeaderComponent, {
      inputs: { titulo: 'Alunos', subtitulo: '12 ativos', faixas: true },
    });
    expect(screen.getByRole('heading', { level: 1, name: 'Alunos' })).toBeInTheDocument();
    expect(screen.getByText('12 ativos')).toBeInTheDocument();
    expect(fixture.nativeElement).toHaveClass('com-faixas');
  });

  it('sem subtítulo não mostra o parágrafo', async () => {
    const { container } = await render(PageHeaderComponent, { inputs: { titulo: 'X' } });
    expect(container.querySelector('.subtitulo')).toBeNull();
  });
});

describe('SurfaceComponent', () => {
  it('aplica elevação e preenchimento', async () => {
    const { fixture } = await render(SurfaceComponent, {
      inputs: { elevation: 'md', padding: 'lg' },
    });
    expect(fixture.nativeElement).toHaveClass('e-md', 'p-lg');
  });
});
