import { render, screen } from '@testing-library/angular';
import { SkeletonComponent } from '../feedbacks/skeleton/skeleton.component';
import { RpeBadgeComponent } from './rpe-badge/rpe-badge.component';
import { StatusChipComponent } from './status-chip/status-chip.component';

describe('RpeBadgeComponent', () => {
  it('mostra faixa de RPE e some sem RPE', async () => {
    const { rerender, container } = await render(RpeBadgeComponent, { inputs: { min: 6, max: 7 } });
    expect(screen.getByText('RPE 6–7')).toHaveAttribute('title', expect.stringContaining('6–7'));
    await rerender({ inputs: { min: null, max: null } });
    expect(container.textContent?.trim()).toBe('');
  });
});

describe('StatusChipComponent', () => {
  it('tem texto, ícone e tom', async () => {
    const { fixture } = await render(StatusChipComponent, {
      inputs: { texto: 'Salvo', tom: 'sucesso', icone: 'check' },
    });
    expect(screen.getByText('Salvo')).toBeInTheDocument();
    expect(fixture.nativeElement).toHaveClass('tom-sucesso');
  });
});

describe('SkeletonComponent', () => {
  it('anuncia o carregamento e desenha os blocos', async () => {
    const { container } = await render(SkeletonComponent, {
      inputs: { quantidade: 2, rotulo: 'Carregando a semana…' },
    });
    expect(screen.getByRole('status')).toHaveTextContent('Carregando a semana…');
    expect(container.querySelectorAll('.bloco')).toHaveLength(2);
  });
});
